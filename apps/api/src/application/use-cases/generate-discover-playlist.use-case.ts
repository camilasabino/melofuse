import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import {
  RANDOM_SOURCE,
  type RandomSource,
  systemRandom,
} from '@/domain/services/random-source';
import {
  emptyRecipeConstraints,
  supportedSelectionFilters,
} from '@melofuse/contracts';
import type { z } from 'zod';
import {
  CATALOG_PROVIDER_FACTORY,
  type CatalogProviderFactoryPort,
  type CatalogProviderPort,
} from '@/domain/repositories/catalog-provider.port';
import {
  PROVIDER_QUOTA,
  type ProviderQuotaPort,
} from '@/domain/repositories/provider-quota.port';
import {
  DISCOVERY_CATALOG,
  type DiscoveryCatalogPort,
  type SimilarArtistCandidate,
} from '@/domain/repositories/discovery-catalog.port';
import type { TrackAcceptance } from '@/domain/services/accepted-track-pool';
import type { GeneratedPlaylist } from '@/domain/playlist/generated-playlist';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import { GenerationStoppedError } from '@/domain/errors/generation-stopped.error';
import { isDiscoveryHalt } from '@/domain/errors/discovery-provider.error';
import {
  DISCOVER_MIN_SIMILAR,
  buildDiscoverPlaylistDescription,
  buildDiscoverPlaylistName,
  discoverSeedPhrase,
  discoverSimilarFetchPerSeed,
  discoverSimilarTargetForTracks,
  tracksPerSeedForDiscoverTarget,
} from '@/domain/playlist/discover-playlist-name';
import {
  countSimilarArtists,
  similarArtistQueues,
} from '@/domain/discovery/multi-seed-similar-artists';
import {
  GenerateDiscoverPlaylistDto,
  GenerateDiscoverPlaylistSchema,
} from '@/application/dto/generate-discover-playlist.dto';
import {
  ARTIST_MIX_SEED_BUDGET,
  ARTIST_MIX_WORK_POLICY,
} from './artist-mix-work-policy';
import { DiscoverTrackGeneration } from './discover-track-generation';
import { GenerateArtistMixUseCase } from './generate-artist-mix.use-case';
import { discoveryFailureLog } from '@/application/services/discovery-failure-log';
import { recordSeedCount } from '@/application/services/generation-metrics';
import type { HeldArtists } from '@/domain/ai/ai-artist-limit';
import type { Artist } from '@/domain/artist/artist.entity';
import {
  GenerationProgressTracker,
  type ProgressReporter,
} from '@/application/services/generation-progress.tracker';
import { ArtistFilterQualifier } from '@/application/services/artist-filter-qualifier';
import {
  resolveSimilarArtistQueues,
  type ResolvedSimilarArtist,
} from '@/application/services/discover-similar-artist-resolution';
import { isDiscoverArtistTimeSpent } from '@/application/services/discover-artist-time-budget';
import {
  artistSelectionFilters,
  hasArtistSelectionFilters,
} from '@/domain/selection-filters/artist-selection-filters';
import {
  trackSelectionFilters,
  withTrackSelectionFilters,
} from '@/domain/selection-filters/track-selection-filters';

type DiscoverInput = z.output<typeof GenerateDiscoverPlaylistSchema>;
type ArtistDiscoverInput = Extract<DiscoverInput, { kind: 'discover_artist' }>;

@Injectable()
export class GenerateDiscoverPlaylistUseCase {
  private readonly logger = new Logger(GenerateDiscoverPlaylistUseCase.name);
  private readonly trackGeneration: DiscoverTrackGeneration;

  constructor(
    private readonly artistMix: GenerateArtistMixUseCase,
    @Inject(DISCOVERY_CATALOG)
    private readonly discoveryCatalog: DiscoveryCatalogPort,
    @Inject(CATALOG_PROVIDER_FACTORY)
    private readonly catalogs: CatalogProviderFactoryPort,
    @Inject(PROVIDER_QUOTA) private readonly quota: ProviderQuotaPort,
    @Optional()
    @Inject(RANDOM_SOURCE)
    random: RandomSource = systemRandom,
  ) {
    this.trackGeneration = new DiscoverTrackGeneration(
      discoveryCatalog,
      random,
      this.logger,
    );
  }

  async execute(
    raw: GenerateDiscoverPlaylistDto,
    options?: {
      onProgress?: ProgressReporter;
      acceptTrack?: TrackAcceptance;
      heldArtists?: HeldArtists;
    },
  ): Promise<GeneratedPlaylist> {
    const input = GenerateDiscoverPlaylistSchema.parse(raw);
    const onProgress = options?.onProgress;

    this.discoveryCatalog.assertAvailable();
    if (!this.discoveryCatalog.isConfigured()) {
      throw new BusinessRuleError(
        'Last.fm API key is not configured.',
        'LASTFM_NOT_CONFIGURED',
      );
    }

    if (input.kind === 'discover_track') {
      this.quota.assertAvailable();

      return this.trackGeneration.execute(
        this.catalogs.forMarket(input.market),
        input,
        {
          onProgress,
          acceptTrack: withTrackSelectionFilters(
            trackSelectionFilters(input.filters),
            options?.acceptTrack,
          ),
          artistQualifier: this.artistQualifier(input),
        },
      );
    }
    return this.executeFromArtist(input, options);
  }

  private async executeFromArtist(
    input: ArtistDiscoverInput,
    {
      onProgress,
      acceptTrack,
      heldArtists,
    }: {
      onProgress?: ProgressReporter;
      acceptTrack?: TrackAcceptance;
      heldArtists?: HeldArtists;
    } = {},
  ): Promise<GeneratedPlaylist> {
    const tracker = new GenerationProgressTracker(onProgress);

    this.quota.assertAvailable();

    const catalog = this.catalogs.forMarket(input.market);
    const artistTarget =
      input.maxArtists ??
      discoverSimilarTargetForTracks(input.targetTrackCount);
    const requestedSeedIds = [
      input.artistId,
      ...(input.additionalArtistIds ?? []),
    ];
    recordSeedCount(requestedSeedIds.length);
    // Each seed is one unit. Each similar artist still to resolve is another.
    // Last.fm has no progress unit, so the band stays on the seeds until artists match.
    const preparationTotal = requestedSeedIds.length + artistTarget;
    tracker.report('resolving_seeds', 0, preparationTotal);
    const seeds = await this.resolveSeedArtists(catalog, requestedSeedIds);
    tracker.report('resolving_seeds', seeds.length, preparationTotal);
    const seedNames = seeds.map((seed) => seed.name);

    const artists = heldArtists?.fillsLimit
      ? await this.eligibleHeldArtists(input, heldArtists, seeds)
      : await this.resolveSimilarArtists(input, {
          catalog,
          seeds,
          artistTarget,
          uncountedIds: heldArtists?.artists.map((artist) => artist.id),
          tracker,
          preparationTotal,
        });

    const tracksPerSeed = tracksPerSeedForDiscoverTarget(
      input.targetTrackCount,
      artists.length,
    );

    const name = buildDiscoverPlaylistName(...seedNames);
    const description =
      input.description?.trim() ||
      buildDiscoverPlaylistDescription({
        seedName: discoverSeedPhrase(seedNames),
        seedType: 'artist',
      });
    const recipeSeeds = seeds.map((seed) => ({
      id: seed.id.getValue(),
      name: seed.name,
      imageUrl: seed.imageUrl ?? null,
    }));
    const [primarySeed, ...otherSeeds] = recipeSeeds;
    const additionalSeeds = otherSeeds.map(({ id, name }) => ({ id, name }));
    const generation = {
      version: 2 as const,
      ...emptyRecipeConstraints(),
      kind: 'discover_artist' as const,
      targetTrackCount: input.targetTrackCount,
      ...(input.maxArtists === undefined
        ? {}
        : { maxArtists: input.maxArtists }),
      seed: primarySeed,
      ...(additionalSeeds.length > 0 ? { additionalSeeds } : {}),
      filters: input.filters,
      popularity: input.popularity,
      orderMode: input.orderMode,
    };

    this.logger.debug(
      `Discover artist mix: target ${input.targetTrackCount}, ${artists.length} artist(s), ${tracksPerSeed} track(s)/artist`,
    );

    return this.artistMix.execute(
      {
        market: input.market,
        kind: 'artist_mix',
        name,
        description,
        artistIds: artists.map((a) => a.id),
        artists,
        filters: supportedSelectionFilters('artist_mix', input.filters),
        tracksPerSeed,
        popularity: input.popularity,
        orderMode: input.orderMode,
        maxTracks: input.targetTrackCount,
        displaySeeds: recipeSeeds.map((seed) => ({
          type: 'artist' as const,
          ...seed,
        })),
        generation,
      },
      {
        onProgress,
        acceptTrack,
        workPolicy: ARTIST_MIX_WORK_POLICY.COVERAGE_FIRST_BOUNDED,
        seedBudget: ARTIST_MIX_SEED_BUDGET.DERIVED_SEEDS,
      },
    );
  }

  private async resolveSimilarArtists(
    input: ArtistDiscoverInput,
    {
      catalog,
      seeds,
      artistTarget,
      uncountedIds,
      tracker,
      preparationTotal,
    }: {
      catalog: CatalogProviderPort;
      seeds: readonly Artist[];
      artistTarget: number;
      uncountedIds?: readonly string[];
      tracker: GenerationProgressTracker;
      preparationTotal: number;
    },
  ): Promise<ResolvedSimilarArtist[]> {
    const seedNames = seeds.map((seed) => seed.name);

    let similarQueues: SimilarArtistCandidate[][];
    try {
      similarQueues = await this.collectSimilarArtists(
        seedNames,
        discoverSimilarFetchPerSeed(artistTarget, seedNames.length),
      );
    } catch (error) {
      if (isDiscoveryHalt(error) || error instanceof GenerationStoppedError) {
        throw error;
      }
      this.logger.warn(
        discoveryFailureLog('lastfm_similar_failed', error, {
          flow: 'discover_artist',
        }),
      );
      throw new BusinessRuleError(
        'Could not load similar artists from Last.fm.',
        'LASTFM_SIMILAR_FAILED',
      );
    }

    const similarCount = countSimilarArtists(similarQueues);
    if (similarCount < DISCOVER_MIN_SIMILAR) {
      throw new BusinessRuleError(
        'Not enough similar artists to build a Discover mix. Try another seed.',
        'DISCOVER_NOT_ENOUGH_SIMILAR',
        { seed: seedNames.join(', '), found: similarCount },
      );
    }

    const artistQualifier = this.artistQualifier(input);
    let stoppedForTime = false;
    const resolvedSimilar = await resolveSimilarArtistQueues({
      catalog,
      queues: similarQueues,
      seedIds: seeds.map((seed) => seed.id.getValue()),
      limit: artistTarget,
      uncountedIds,
      artistQualifier,
      onResolved: (resolvedCount) => {
        tracker.report(
          'resolving_seeds',
          seeds.length + resolvedCount,
          preparationTotal,
        );
      },
      isOutOfTime: (resolvedCount, msPerSearch) => {
        stoppedForTime ||= isDiscoverArtistTimeSpent(
          resolvedCount,
          msPerSearch,
        );
        return stoppedForTime;
      },
    });
    artistQualifier?.assertEnforceable();
    if (stoppedForTime) {
      this.logger.log(
        JSON.stringify({
          event: 'discover.artist_time_budget',
          requested: artistTarget,
          resolved: resolvedSimilar.length,
        }),
      );
    }

    if (resolvedSimilar.length < DISCOVER_MIN_SIMILAR) {
      throw new BusinessRuleError(
        'Could not match enough similar artists on Spotify. Try another seed.',
        'DISCOVER_RESOLVE_FAILED',
        { seed: seedNames.join(', '), resolved: resolvedSimilar.length },
      );
    }

    return resolvedSimilar;
  }

  /**
   * No other artist may join, so there is nothing to rank or to search for. Seeds
   * stay out of the results, and artist filters still apply to new songs.
   */
  private async eligibleHeldArtists(
    input: ArtistDiscoverInput,
    held: HeldArtists,
    seeds: readonly Artist[],
  ): Promise<ResolvedSimilarArtist[]> {
    const seedIds = new Set(seeds.map((seed) => seed.id.getValue()));
    const candidates = held.artists.filter((artist) => !seedIds.has(artist.id));
    const artistQualifier = this.artistQualifier(input);
    await artistQualifier?.prefetch(candidates);
    artistQualifier?.assertEnforceable();

    const verdicts = await Promise.all(
      candidates.map(
        (artist) => artistQualifier?.qualifies(artist) ?? Promise.resolve(true),
      ),
    );
    const eligible = candidates.filter((_, index) => verdicts[index]);
    if (eligible.length === 0) {
      throw BusinessRuleError.noTracksFound({
        names: held.artists.map((artist) => artist.name),
        popularity: input.popularity,
        source: 'artists',
      });
    }

    return eligible;
  }

  private artistQualifier(input: DiscoverInput): ArtistFilterQualifier | null {
    const filters = artistSelectionFilters(input.filters);
    return hasArtistSelectionFilters(filters)
      ? ArtistFilterQualifier.create(
          this.discoveryCatalog,
          filters,
          this.logger,
        )
      : null;
  }

  private async resolveSeedArtists(
    catalog: CatalogProviderPort,
    artistIds: string[],
  ) {
    const artists = await catalog.getArtistsByIds(artistIds, {
      omitAbsent: true,
    });
    if (artists.length === artistIds.length) {
      return artists;
    }

    const found = new Set(artists.map((artist) => artist.id.getValue()));
    throw new BusinessRuleError(
      'Seed artist could not be resolved on Spotify.',
      'ARTIST_RESOLVE_FAILED',
      { id: artistIds.find((id) => !found.has(id)) },
    );
  }

  private async collectSimilarArtists(
    seedNames: string[],
    fetchPerSeed: number,
  ): Promise<SimilarArtistCandidate[][]> {
    const answers: SimilarArtistCandidate[][] = [];
    for (const seedName of seedNames) {
      answers.push(
        await this.discoveryCatalog.getSimilarArtists(seedName, fetchPerSeed),
      );
    }
    return similarArtistQueues(answers, seedNames);
  }
}
