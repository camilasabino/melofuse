import type { Logger } from '@nestjs/common';
import { normalizeArtistName } from '@/domain/artist/artist-name-match';
import {
  countSimilarSongs,
  similarSongKey,
  withRelativeMatch,
  type SeedArtist,
  type SimilarSong,
} from '@/domain/discovery/multi-seed-similar-tracks';
import { isSeedArtistCandidate } from '@/domain/discovery/seed-artist-share';
import { primaryArtistName } from '@/domain/discovery/similar-track-query';
import {
  DiscoveryProviderError,
  isDiscoveryHalt,
} from '@/domain/errors/discovery-provider.error';
import { GenerationStoppedError } from '@/domain/errors/generation-stopped.error';
import {
  DISCOVER_FALLBACK_SIMILAR_ARTISTS_LIMIT,
  DISCOVER_FALLBACK_TOP_TRACKS_MAX,
  DISCOVER_FALLBACK_TOP_TRACKS_MIN,
  DISCOVER_FALLBACK_TOP_TRACKS_PER_ARTIST,
  DISCOVER_MIN_SIMILAR_TRACKS,
} from '@/domain/playlist/discover-playlist-name';
import type {
  DiscoveryArtistIdentity,
  DiscoveryCatalogPort,
} from '@/domain/repositories/discovery-catalog.port';
import type { Track } from '@/domain/track/track.entity';
import { discoveryFailureLog } from './discovery-failure-log';
import { asFallback } from './generation-metrics';
import type { FallbackName } from './generation-spend';

export type SimilarTrackRef = SimilarSong & {
  artist?: DiscoveryArtistIdentity;
  fallback?: FallbackName;
  seedArtistId?: string;
};

type SeedExclusions = {
  artists: readonly SeedArtist[];
  keys: readonly string[];
  isAlternateSeedSong: (artistName: string, title: string) => boolean;
};

type FallbackOutcome = { error: Error | null; stop: boolean };

type ArtistFallbackGroup = {
  seedArtist: SeedArtist;
  lists: SimilarTrackCandidateList[];
};

export class SimilarTrackCandidateList {
  readonly items: SimilarTrackRef[] = [];
  relatedCount = 0;
  similarArtistsUsed = false;
  private readonly seen: Set<string>;

  constructor(
    readonly seedArtist: SeedArtist,
    private readonly exclusions: SeedExclusions,
    private readonly limit: number,
    seen: Iterable<string> = exclusions.keys,
  ) {
    this.seen = new Set(seen);
  }

  get isFull(): boolean {
    return this.relatedCount >= this.limit;
  }

  related(): SimilarTrackRef[] {
    return this.items.filter((item) => !this.isBySeedArtist(item.artistName));
  }

  bySeedArtists(): SimilarTrackRef[] {
    return this.items.filter((item) => this.isBySeedArtist(item.artistName));
  }

  isBySeedArtist(artistName: string): boolean {
    return this.exclusions.artists.some(({ name }) =>
      isSeedArtistCandidate(artistName, name),
    );
  }

  emptyBeside(
    lists: readonly SimilarTrackCandidateList[],
  ): SimilarTrackCandidateList {
    return new SimilarTrackCandidateList(
      this.seedArtist,
      this.exclusions,
      this.limit,
      lists.flatMap((list) => [...list.seen]),
    );
  }

  push(items: SimilarTrackRef[]): SimilarTrackRef[] {
    const added: SimilarTrackRef[] = [];
    for (const item of items) {
      if (this.isFull) {
        break;
      }
      const name = item.name.trim();
      const artistName = item.artistName.trim();
      if (!name || !artistName) {
        continue;
      }
      const key = normalizeTrackKey(artistName, name);
      if (
        this.seen.has(key) ||
        this.exclusions.isAlternateSeedSong(artistName, name)
      ) {
        continue;
      }
      this.seen.add(key);
      const candidate = { ...item, name, artistName };
      this.items.push(candidate);
      added.push(candidate);
      if (!this.isBySeedArtist(artistName)) {
        this.relatedCount += 1;
      }
    }
    return added;
  }
}

export class DiscoverSimilarTrackCandidates {
  constructor(
    private readonly discoveryCatalog: DiscoveryCatalogPort,
    private readonly logger: Logger,
  ) {}

  async collect(
    seedTracks: readonly Track[],
    limit: number,
  ): Promise<SimilarTrackCandidateList[]> {
    const exclusions = seedExclusions(seedTracks);
    const lists: SimilarTrackCandidateList[] = [];

    for (const seedTrack of seedTracks) {
      const similar = await this.discoveryCatalog.getSimilarTracks(
        seedTrack.artistName,
        seedTrack.name,
        limit,
      );
      const list = new SimilarTrackCandidateList(
        seedArtistOf(seedTrack),
        exclusions,
        limit,
      );
      list.push(
        withRelativeMatch(similar).map((t) => ({
          name: t.name,
          artistName: t.artistName,
          playcount: t.playcount,
          relativeMatch: t.relativeMatch,
        })),
      );
      lists.push(list);
    }

    let providerFailure: Error | null = null;
    const thin = lists.filter(
      (list) => list.relatedCount < DISCOVER_MIN_SIMILAR_TRACKS,
    );

    if (thin.length > 0) {
      this.logger.debug(
        `Discover track fallback: similar artists (have ${thin.map((list) => list.relatedCount).join(', ')} related)`,
      );
      const outcome = await this.useDiscoveryFallback(
        lists,
        'similar_artists',
        () =>
          asFallback('similar_artists', () =>
            this.loadSimilarArtistTracks(groupBySeedArtist(thin)),
          ),
      );
      providerFailure = outcome.error;
      if (outcome.stop) {
        return finishCandidates(lists, providerFailure);
      }
    }

    const relatedCount = countSimilarSongs(lists.map((list) => list.related()));
    if (relatedCount < DISCOVER_MIN_SIMILAR_TRACKS) {
      this.logger.debug(
        `Discover track fallback: seed artist top tracks (have ${relatedCount} related)`,
      );
      for (const group of groupBySeedArtist(lists)) {
        const outcome = await this.useDiscoveryFallback(
          lists,
          'seed_artist_top_tracks',
          () => this.loadSeedArtistTopTracks(group, limit),
        );
        providerFailure ??= outcome.error;
        if (outcome.stop) {
          break;
        }
      }
    }

    return finishCandidates(lists, providerFailure);
  }

  async supplement(
    lists: readonly SimilarTrackCandidateList[],
  ): Promise<SimilarTrackRef[]> {
    if (lists.some((list) => list.similarArtistsUsed)) {
      return [];
    }
    const target = lists.length === 1 ? lists[0] : lists[0].emptyBeside(lists);
    const groups = groupBySeedArtist(lists).map(({ seedArtist }) => ({
      seedArtist,
      lists: [target],
    }));

    this.logger.debug(
      `Discover track supplement: similar artists (have ${countSimilarSongs(lists.map((list) => list.related()))} related)`,
    );
    try {
      const added = await asFallback('similar_artists', () =>
        this.loadSimilarArtistTracks(groups),
      );
      return added.filter((item) => !target.isBySeedArtist(item.artistName));
    } catch (error) {
      if (isDiscoveryHalt(error) || error instanceof GenerationStoppedError) {
        throw error;
      }
      this.logger.warn(
        discoveryFailureLog('discover_fallback_failed', error, {
          fallback: 'similar_artist_supplement',
          keptCandidates: countItems(lists),
        }),
      );
      return [];
    }
  }

  private async loadSimilarArtistTracks(
    groups: readonly ArtistFallbackGroup[],
  ): Promise<SimilarTrackRef[]> {
    const added: SimilarTrackRef[] = [];
    const failures: unknown[] = [];
    const keepOtherSeeds = (error: unknown): void => {
      if (abortsEveryFallback(error)) {
        throw error;
      }
      failures.push(error);
    };

    const pending: Array<
      ArtistFallbackGroup & { similar: DiscoveryArtistIdentity[] }
    > = [];
    for (const group of groups) {
      for (const list of group.lists) {
        list.similarArtistsUsed = true;
      }
      try {
        const similar = await this.discoveryCatalog.getSimilarArtists(
          group.seedArtist.name,
          DISCOVER_FALLBACK_SIMILAR_ARTISTS_LIMIT,
        );
        pending.push({ ...group, similar: [...similar] });
      } catch (error) {
        keepOtherSeeds(error);
      }
    }

    const charted = new Set<string>();
    let open = pending;
    while (
      open.length > 0 &&
      charted.size < DISCOVER_FALLBACK_SIMILAR_ARTISTS_LIMIT
    ) {
      for (const group of open) {
        if (charted.size >= DISCOVER_FALLBACK_SIMILAR_ARTISTS_LIMIT) {
          break;
        }
        if (group.lists.every((list) => list.isFull)) {
          group.similar = [];
          continue;
        }
        const artist = takeUncharted(group.similar, charted);
        if (!artist) {
          continue;
        }
        charted.add(normalizeArtistName(artist.name));
        try {
          added.push(...(await this.pushArtistChart(group.lists, artist)));
        } catch (error) {
          keepOtherSeeds(error);
          group.similar = [];
        }
      }
      open = open.filter((group) => group.similar.length > 0);
    }

    if (
      failures.length > 0 &&
      (failures.length === groups.length || added.length === 0)
    ) {
      throw failures[0];
    }
    for (const failure of failures) {
      this.logger.warn(
        discoveryFailureLog('discover_fallback_failed', failure, {
          fallback: 'similar_artists',
          keptCandidates: added.length,
        }),
      );
    }
    return added;
  }

  private async pushArtistChart(
    lists: readonly SimilarTrackCandidateList[],
    artist: DiscoveryArtistIdentity,
  ): Promise<SimilarTrackRef[]> {
    const top = await this.discoveryCatalog.getTopTracksForArtist(
      artist,
      DISCOVER_FALLBACK_TOP_TRACKS_PER_ARTIST,
    );
    const candidates = top.map((t) => ({
      name: t.trackName,
      artistName: t.artistName || artist.name,
      playcount: t.playcount,
      artist: { name: artist.name, mbid: artist.mbid },
      fallback: 'similar_artists' as const,
    }));
    return lists.flatMap((list) => list.push(candidates));
  }

  private async loadSeedArtistTopTracks(
    { seedArtist, lists }: ArtistFallbackGroup,
    limit: number,
  ): Promise<void> {
    const top = await asFallback('seed_artist_top_tracks', () =>
      this.discoveryCatalog.getTopTracksForArtist(
        { name: seedArtist.name },
        Math.min(
          DISCOVER_FALLBACK_TOP_TRACKS_MAX,
          Math.max(limit, DISCOVER_FALLBACK_TOP_TRACKS_MIN),
        ),
      ),
    );
    lists[0].push(
      top.map((t) => ({
        name: t.trackName,
        artistName: t.artistName,
        playcount: t.playcount,
        fallback: 'seed_artist_top_tracks',
      })),
    );
  }

  private async useDiscoveryFallback(
    lists: readonly SimilarTrackCandidateList[],
    fallback: string,
    load: () => Promise<unknown>,
  ): Promise<FallbackOutcome> {
    try {
      await load();
      return { error: null, stop: false };
    } catch (error) {
      if (isDiscoveryHalt(error) || error instanceof GenerationStoppedError) {
        throw error;
      }
      this.logger.warn(
        discoveryFailureLog('discover_fallback_failed', error, {
          fallback,
          keptCandidates: countItems(lists),
        }),
      );
      return {
        error:
          error instanceof Error
            ? error
            : new Error('Last.fm discovery fallback failed'),
        stop: stopsDiscoveryFallbacks(error),
      };
    }
  }
}

export function seedArtistOf(seedTrack: Track): SeedArtist {
  return {
    id: seedTrack.artistId.getValue(),
    name: primaryArtistName(seedTrack.artistName) || seedTrack.artistName,
  };
}

export function distinctSeedArtists(
  seedTracks: readonly Track[],
): SeedArtist[] {
  const artists = new Map(
    seedTracks.map((track) => [track.artistId.getValue(), seedArtistOf(track)]),
  );
  return [...artists.values()];
}

function seedExclusions(seedTracks: readonly Track[]): SeedExclusions {
  // A single seed keeps matching only the exact name before resolution;
  // alternate versions of it are still removed afterwards.
  const songs = new Set(
    seedTracks.length > 1
      ? seedTracks.map((track) => similarSongKey(track.artistName, track.name))
      : [],
  );
  return {
    artists: distinctSeedArtists(seedTracks),
    keys: seedTracks.map((track) =>
      normalizeTrackKey(track.artistName, track.name),
    ),
    isAlternateSeedSong: (artistName, title) =>
      songs.has(similarSongKey(artistName, title)),
  };
}

function groupBySeedArtist(
  lists: readonly SimilarTrackCandidateList[],
): ArtistFallbackGroup[] {
  const groups = new Map<string, ArtistFallbackGroup>();
  for (const list of lists) {
    const group = groups.get(list.seedArtist.id) ?? {
      seedArtist: list.seedArtist,
      lists: [],
    };
    group.lists.push(list);
    groups.set(list.seedArtist.id, group);
  }
  return [...groups.values()];
}

function takeUncharted(
  artists: DiscoveryArtistIdentity[],
  charted: ReadonlySet<string>,
): DiscoveryArtistIdentity | undefined {
  let artist = artists.shift();
  while (artist && charted.has(normalizeArtistName(artist.name))) {
    artist = artists.shift();
  }
  return artist;
}

function finishCandidates(
  lists: SimilarTrackCandidateList[],
  providerFailure: Error | null,
): SimilarTrackCandidateList[] {
  if (countItems(lists) === 0 && providerFailure instanceof Error) {
    throw providerFailure;
  }
  return lists;
}

function countItems(lists: readonly SimilarTrackCandidateList[]): number {
  return lists.reduce((total, list) => total + list.items.length, 0);
}

function stopsDiscoveryFallbacks(error: unknown): boolean {
  return (
    error instanceof DiscoveryProviderError &&
    error.category === 'authentication'
  );
}

function abortsEveryFallback(error: unknown): boolean {
  return (
    isDiscoveryHalt(error) ||
    error instanceof GenerationStoppedError ||
    stopsDiscoveryFallbacks(error)
  );
}

function normalizeTrackKey(artistName: string, trackName: string): string {
  return `${normalizeArtistName(artistName)}|${normalizeArtistName(trackName)}`;
}
