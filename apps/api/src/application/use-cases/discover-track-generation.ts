import type { Logger } from '@nestjs/common';
import {
  emptyRecipeConstraints,
  type PlaylistGeneration,
  type TrackSeedDto,
} from '@melofuse/contracts';
import type { z } from 'zod';
import type { GenerateDiscoverPlaylistSchema } from '@/application/dto/generate-discover-playlist.dto';
import type { ArtistFilterQualifier } from '@/application/services/artist-filter-qualifier';
import { CatalogArtistIdentity } from '@/application/services/catalog-artist-identity';
import {
  DiscoverSimilarTrackCandidates,
  distinctSeedArtists,
  type SimilarTrackCandidateList,
  type SimilarTrackRef,
} from '@/application/services/discover-similar-track-candidates';
import { resolveSimilarTrackQueues } from '@/application/services/discover-similar-track-resolution';
import { discoveryFailureLog } from '@/application/services/discovery-failure-log';
import { recordSeedCount } from '@/application/services/generation-metrics';
import {
  GenerationProgressTracker,
  type ProgressReporter,
} from '@/application/services/generation-progress.tracker';
import {
  countSimilarSongs,
  orderSimilarSongQueue,
  seedArtistSongQueues,
  similarTrackQueues,
} from '@/domain/discovery/multi-seed-similar-tracks';
import { isPathSafeCatalogId } from '@/domain/value-objects/catalog-id';
import {
  isSeedArtistTrack,
  seedArtistTrackAllowance,
} from '@/domain/discovery/seed-artist-share';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import { isDiscoveryHalt } from '@/domain/errors/discovery-provider.error';
import { GenerationStoppedError } from '@/domain/errors/generation-stopped.error';
import { InvalidProviderResponseError } from '@/domain/errors/invalid-provider-response.error';
import { SpotifyProviderError } from '@/domain/errors/spotify-provider.error';
import { seedResolveAttemptLimit } from '@/domain/genre/catalog-resolve';
import {
  DISCOVER_FALLBACK_SIMILAR_ARTISTS_LIMIT,
  DISCOVER_SIMILAR_TRACK_FETCH,
  buildDiscoverPlaylistDescription,
  buildDiscoverPlaylistName,
  buildDiscoverTracksDescription,
  minimumResolvedDiscoverTracks,
} from '@/domain/playlist/discover-playlist-name';
import {
  GeneratedPlaylist,
  pickLinkedCoverArtwork,
  trackCoverSource,
} from '@/domain/playlist/generated-playlist';
import type {
  CatalogLookup,
  CatalogProviderPort,
} from '@/domain/repositories/catalog-provider.port';
import type { DiscoveryCatalogPort } from '@/domain/repositories/discovery-catalog.port';
import type { RandomSource } from '@/domain/services/random-source';
import type { TrackAcceptance } from '@/domain/services/accepted-track-pool';
import { createOrderingStrategy } from '@/domain/services/strategies/track-ordering.strategy';
import { Track } from '@/domain/track/track.entity';
import { readTrackPopularity } from '@/domain/track/track-popularity';
import { ArtistId } from '@/domain/value-objects/artist-id.vo';
import { TrackId } from '@/domain/value-objects/track-id.vo';

const HTTP_NOT_FOUND = 404;
const MERGED_CANDIDATES_STEP = 1;

export type TrackDiscoverInput = Extract<
  z.output<typeof GenerateDiscoverPlaylistSchema>,
  { kind: 'discover_track' }
>;

type RequestedSeed = { trackId: string; snapshot: TrackSeedDto };

type TrackSelectionContext = {
  seedTracks: readonly Track[];
  lists: readonly SimilarTrackCandidateList[];
  input: TrackDiscoverInput;
  tracker: GenerationProgressTracker;
  resolution: {
    catalog: CatalogProviderPort;
    acceptTrack?: TrackAcceptance;
    artistQualifier: ArtistFilterQualifier | null;
    identity: CatalogArtistIdentity;
    triedSongs?: Set<string>;
  };
};

export class DiscoverTrackGeneration {
  private readonly candidates: DiscoverSimilarTrackCandidates;

  constructor(
    discoveryCatalog: DiscoveryCatalogPort,
    private readonly random: RandomSource,
    private readonly logger: Logger,
  ) {
    this.candidates = new DiscoverSimilarTrackCandidates(
      discoveryCatalog,
      logger,
    );
  }

  async execute(
    catalog: CatalogProviderPort,
    input: TrackDiscoverInput,
    options: {
      onProgress?: ProgressReporter;
      acceptTrack?: TrackAcceptance;
      artistQualifier: ArtistFilterQualifier | null;
    },
  ): Promise<GeneratedPlaylist> {
    const tracker = new GenerationProgressTracker(options.onProgress);
    const requested: RequestedSeed[] = [
      { trackId: input.trackId, snapshot: input.track },
      ...(input.additionalTracks ?? []).map((track) => ({
        trackId: track.id,
        snapshot: track,
      })),
    ];
    recordSeedCount(requested.length);
    // One checkpoint per seed track, then one for the similar-candidate lists.
    // Last.fm sits between them and does not move the band.
    const preparationTotal = requested.length + MERGED_CANDIDATES_STEP;
    tracker.report('resolving_seeds', 0, preparationTotal);
    const lookup = await this.lookupSeeds(catalog, requested);
    const seedTracks: Track[] = [];
    for (const seed of requested) {
      seedTracks.push(this.resolveSeedTrack(lookup, seed));
      tracker.report('resolving_seeds', seedTracks.length, preparationTotal);
    }

    const lists = await this.collectCandidates(seedTracks);
    tracker.report('resolving_seeds', preparationTotal, preparationTotal);

    const selected = await this.selectDiverseTracks({
      seedTracks,
      lists,
      input,
      tracker,
      resolution: {
        catalog,
        acceptTrack: options.acceptTrack,
        artistQualifier: options.artistQualifier,
        identity: new CatalogArtistIdentity(
          catalog,
          DISCOVER_FALLBACK_SIMILAR_ARTISTS_LIMIT,
        ),
        triedSongs: seedTracks.length > 1 ? new Set() : undefined,
      },
    });

    return this.buildPlaylist(seedTracks, selected, input);
  }

  private async collectCandidates(
    seedTracks: readonly Track[],
  ): Promise<SimilarTrackCandidateList[]> {
    try {
      return await this.candidates.collect(
        seedTracks,
        DISCOVER_SIMILAR_TRACK_FETCH,
      );
    } catch (error) {
      if (isDiscoveryHalt(error) || error instanceof GenerationStoppedError) {
        throw error;
      }
      this.logger.warn(
        discoveryFailureLog('lastfm_similar_failed', error, {
          flow: 'discover_track',
        }),
      );
      throw new BusinessRuleError(
        'Could not load similar tracks from Last.fm.',
        'LASTFM_SIMILAR_FAILED',
      );
    }
  }

  private buildPlaylist(
    seedTracks: readonly Track[],
    selected: Track[],
    input: TrackDiscoverInput,
  ): GeneratedPlaylist {
    const tracksByArtist = groupTracksByArtist(selected);
    const ordered = createOrderingStrategy(input.orderMode, this.random).order(
      tracksByArtist,
    );
    const tracks = ordered.slice(0, input.targetTrackCount);
    const seedNames = seedTracks.map((track) => track.name);

    if (tracks.length === 0) {
      throw BusinessRuleError.noTracksFound({
        names: seedNames,
        popularity: input.popularity,
        source: 'artists',
      });
    }

    const description =
      input.description?.trim() ||
      (seedTracks.length > 1
        ? buildDiscoverTracksDescription(seedNames)
        : buildDiscoverPlaylistDescription({
            seedName: seedTracks[0].name,
            seedType: 'track',
            artistName: seedTracks[0].artistName,
          }));

    this.logger.debug(
      `Discover track mix: ${tracks.length}/${input.targetTrackCount}`,
    );

    return GeneratedPlaylist.create({
      name: buildDiscoverPlaylistName(...seedNames),
      description,
      seeds: seedTracks.map((track) => ({
        type: 'track' as const,
        ...trackSeedOf(track),
      })),
      tracks,
      generation: recipeOf(seedTracks, input),
      coverArtwork: pickLinkedCoverArtwork(
        [...seedTracks, ...tracks].map(trackCoverSource),
      ),
    });
  }

  private async selectDiverseTracks(
    context: TrackSelectionContext,
  ): Promise<Track[]> {
    const { seedTracks, lists } = context;
    const target = context.input.targetTrackCount;
    const minimumTracks = minimumResolvedDiscoverTracks(target);
    const seedNames = seedTracks.map((track) => track.name).join(', ');
    const relatedLanes = lists.map((list) => list.related());
    const relatedCount = countSimilarSongs(relatedLanes);
    const seedArtistSongCount = lists.reduce(
      (total, list) => total + list.bySeedArtists().length,
      0,
    );
    const reachable =
      relatedCount + seedArtistTrackAllowance(relatedCount, target);

    if (reachable < minimumTracks) {
      this.logger.debug(
        `Discover track diversity: ${relatedCount} related candidate(s), ${seedArtistSongCount} from the seed artists`,
      );
      throw new BusinessRuleError(
        'Not enough related tracks to build a Discover mix. Try another song.',
        'DISCOVER_NOT_ENOUGH_SIMILAR',
        { seed: seedNames, found: relatedCount },
      );
    }

    const { relatedTracks, seedArtistTracks } = await this.resolveByArtistShare(
      context,
      relatedLanes,
    );
    context.resolution.artistQualifier?.assertEnforceable();
    const allowance = seedArtistTrackAllowance(relatedTracks.length, target);
    const keptSeedArtistTracks = seedArtistTracks.slice(0, allowance);
    const selected = [...relatedTracks, ...keptSeedArtistTracks];

    if (seedArtistTracks.length > 0 || seedArtistSongCount > 0) {
      this.logger.debug(
        `Discover track diversity: ${relatedTracks.length} related track(s), kept ${keptSeedArtistTracks.length}/${seedArtistTracks.length} seed-artist track(s) (allowance ${allowance})`,
      );
    }

    if (selected.length >= minimumTracks) {
      return selected;
    }
    if (relatedTracks.length + seedArtistTracks.length >= minimumTracks) {
      throw new BusinessRuleError(
        'Not enough related tracks from other artists to build a Discover mix. Try another song.',
        'DISCOVER_NOT_ENOUGH_SIMILAR',
        { seed: seedNames, found: relatedTracks.length },
      );
    }
    throw new BusinessRuleError(
      'Could not match enough related tracks on Spotify. Try another song.',
      'DISCOVER_RESOLVE_FAILED',
      { seed: seedNames, resolved: selected.length },
    );
  }

  private async resolveByArtistShare(
    context: TrackSelectionContext,
    relatedLanes: SimilarTrackRef[][],
  ): Promise<{ relatedTracks: Track[]; seedArtistTracks: Track[] }> {
    const { seedTracks, lists, input, tracker } = context;
    const target = input.targetTrackCount;
    const seedArtists = distinctSeedArtists(seedTracks);
    const isRelated = (track: Track) =>
      !seedArtists.some(({ id }) => isSeedArtistTrack(track, id));
    const reportMatched = (matched: number): void => {
      tracker.report(
        'matching_tracks',
        Math.min(matched, target),
        Math.max(1, target),
      );
    };

    reportMatched(0);
    const related = await resolveSimilarTrackQueues({
      ...context.resolution,
      queues: this.ordered(similarTrackQueues(relatedLanes), input, target),
      excludedTracks: seedTracks,
      limit: target,
      maxAttempts: seedResolveAttemptLimit(target),
      onMatched: reportMatched,
      countsTowardLimit: isRelated,
    });
    const resolved = [
      ...related.tracks,
      ...(await this.resolveSimilarArtistSupplement(context, {
        resolved: related.tracks,
        attemptsLeft: seedResolveAttemptLimit(target) - related.attempted,
        isRelated,
        reportMatched,
      })),
    ];
    const relatedTracks = resolved.filter(isRelated);
    const seedArtistTracks = resolved.filter((track) => !isRelated(track));
    const missing =
      seedArtistTrackAllowance(relatedTracks.length, target) -
      seedArtistTracks.length;

    if (missing > 0) {
      const queues = seedArtistSongQueues(
        lists.map((list) => list.bySeedArtists()),
        seedArtists,
      );
      const extra = await resolveSimilarTrackQueues({
        ...context.resolution,
        queues: this.ordered(queues, input, missing),
        excludedTracks: [...seedTracks, ...resolved],
        limit: missing,
        maxAttempts: seedResolveAttemptLimit(missing),
        onMatched: (matched) => reportMatched(relatedTracks.length + matched),
      });
      seedArtistTracks.push(...extra.tracks);
    }

    return { relatedTracks, seedArtistTracks };
  }

  private async resolveSimilarArtistSupplement(
    context: TrackSelectionContext,
    state: {
      resolved: Track[];
      attemptsLeft: number;
      isRelated: (track: Track) => boolean;
      reportMatched: (matched: number) => void;
    },
  ): Promise<Track[]> {
    const { seedTracks, lists, input } = context;
    const found = state.resolved.filter(state.isRelated).length;
    const missing = input.targetTrackCount - found;
    if (missing <= 0 || state.attemptsLeft <= 0) {
      return [];
    }

    const supplement = await this.candidates.supplement(lists);
    const more = await resolveSimilarTrackQueues({
      ...context.resolution,
      queues: this.ordered([supplement], input, missing),
      excludedTracks: [...seedTracks, ...state.resolved],
      limit: missing,
      maxAttempts: state.attemptsLeft,
      onMatched: (matched) => state.reportMatched(found + matched),
      countsTowardLimit: state.isRelated,
    });
    return more.tracks;
  }

  private ordered(
    queues: SimilarTrackRef[][],
    input: TrackDiscoverInput,
    needed: number,
  ): SimilarTrackRef[][] {
    return queues.map((queue) =>
      orderSimilarSongQueue(queue, input.popularity, needed, this.random),
    );
  }

  private async lookupSeeds(
    catalog: CatalogProviderPort,
    requested: readonly RequestedSeed[],
  ): Promise<CatalogLookup<Track>> {
    const unusable = requested.find(
      ({ trackId }) => !isPathSafeCatalogId(trackId),
    );
    if (unusable) {
      throw seedNotResolved(unusable);
    }

    return catalog.lookupTracks(requested.map(({ trackId }) => trackId));
  }

  private resolveSeedTrack(
    lookup: CatalogLookup<Track>,
    seed: RequestedSeed,
  ): Track {
    const { trackId, snapshot } = seed;
    const found = lookup.found.get(trackId);
    if (found?.id.getValue() === trackId) {
      return found;
    }

    const selection = selectedTrack(trackId, snapshot);
    const failure = lookup.failed.get(trackId);
    if (failure && !isTrackNotFound(failure)) {
      if (!selection || !isUnusableLookup(failure)) {
        throw failure;
      }
      this.logger.warn(
        `Discover seed lookup failed, keeping the selection: ${failure.message}`,
      );
    }
    if (selection) {
      return selection;
    }

    throw seedNotResolved(seed);
  }
}

function selectedTrack(trackId: string, snapshot: TrackSeedDto): Track | null {
  if (snapshot.uri !== `spotify:track:${trackId}`) {
    return null;
  }
  return Track.create({
    id: TrackId.create(trackId),
    name: snapshot.name,
    artistId: ArtistId.create(snapshot.artistId),
    artistName: snapshot.artistName,
    durationMs: snapshot.durationMs ?? 0,
    popularity: readTrackPopularity(snapshot.popularity),
    uri: snapshot.uri,
    albumImageUrl: snapshot.albumImageUrl ?? undefined,
  });
}

function seedNotResolved({
  trackId,
  snapshot,
}: RequestedSeed): BusinessRuleError {
  return new BusinessRuleError(
    'Seed track could not be resolved on Spotify.',
    'TRACK_RESOLVE_FAILED',
    { id: trackId, name: snapshot.name },
  );
}

function isTrackNotFound(error: unknown): boolean {
  return (
    error instanceof SpotifyProviderError &&
    error.failure.status === HTTP_NOT_FOUND
  );
}

function isUnusableLookup(
  error: unknown,
): error is SpotifyProviderError | InvalidProviderResponseError {
  return (
    error instanceof InvalidProviderResponseError ||
    (error instanceof SpotifyProviderError &&
      error.code === 'SPOTIFY_REQUEST_REJECTED')
  );
}

function trackSeedOf(track: Track) {
  return {
    id: track.id.getValue(),
    name: track.name,
    artistId: track.artistId.getValue(),
    artistName: track.artistName,
    albumImageUrl: track.albumImageUrl ?? null,
    uri: track.uri,
    durationMs: track.durationMs,
    popularity: track.popularity,
  };
}

function recipeOf(
  seedTracks: readonly Track[],
  input: TrackDiscoverInput,
): PlaylistGeneration {
  const [seed, ...others] = seedTracks.map(trackSeedOf);
  const additionalSeeds = others.map(({ id, name, artistId, artistName }) => ({
    id,
    name,
    artistId,
    artistName,
  }));
  return {
    version: 2,
    ...emptyRecipeConstraints(),
    kind: 'discover_track',
    targetTrackCount: input.targetTrackCount,
    seed,
    ...(additionalSeeds.length > 0 ? { additionalSeeds } : {}),
    filters: input.filters,
    popularity: input.popularity,
    orderMode: input.orderMode,
  };
}

function groupTracksByArtist(tracks: Track[]): Map<string, Track[]> {
  const map = new Map<string, Track[]>();
  for (const track of tracks) {
    const key = track.artistId.getValue();
    const list = map.get(key) ?? [];
    list.push(track);
    map.set(key, list);
  }
  return map;
}
