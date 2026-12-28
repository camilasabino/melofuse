import { Logger } from '@nestjs/common';
import {
  GenerateDiscoverRequestSchema,
  PopularityMode,
} from '@melofuse/contracts';
import { runCancellable } from '@/application/services/generation-cancellation';
import { planCoverageFirstBoundedWork } from './artist-mix-work-policy';
import { GenerationCancelledError } from '@/domain/errors/generation-cancelled.error';
import { SpotifyQuotaStopError } from '@/domain/errors/spotify-quota-stop.error';
import type { Track } from '@/domain/track/track.entity';
import {
  createWorld,
  numbered,
  titles,
  type World,
} from './generation-harness.testing';
import { GeneratePlaylistUseCase } from './generate-playlist.use-case';

const SEED = 'Sade';
const SIMILAR = Array.from(
  { length: 20 },
  (_, index) => `Neighbor ${String.fromCharCode(65 + index)}`,
);

type WorldShape = {
  similar?: readonly string[];
  songsPerArtist?: number;
  artistTags?: Record<string, { name: string; count: number }[]>;
};

function worldWith({
  similar = SIMILAR,
  songsPerArtist = 30,
  artistTags,
}: WorldShape = {}) {
  return createWorld({
    artists: [SEED],
    similarArtists: similar,
    artistCharts: Object.fromEntries(
      [SEED, ...similar].map((name) => [name, titles(name, songsPerArtist)]),
    ),
    artistTags,
  });
}

function request(world: World, overrides: Record<string, unknown> = {}) {
  return GenerateDiscoverRequestSchema.parse({
    kind: 'discover_artist',
    artistId: world.artistId(SEED),
    artist: world.snapshot(SEED),
    targetTrackCount: 30,
    popularity: PopularityMode.BALANCED,
    orderMode: 'artist',
    ...overrides,
  });
}

function playlists(world: World) {
  return new GeneratePlaylistUseCase(
    world.artistMix,
    world.genreMix,
    world.discover,
  );
}

function generate(world: World, overrides: Record<string, unknown> = {}) {
  return playlists(world).execute(request(world, overrides));
}

function perArtist(tracks: readonly Track[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const track of tracks) {
    counts.set(track.artistName, (counts.get(track.artistName) ?? 0) + 1);
  }
  return counts;
}

function searchedArtists(world: World): string[] {
  return world.catalog.searchArtists.mock.calls.map(([name]) => name);
}

function requestCounts(world: World) {
  return {
    spotify: world.spotify.calls.length,
    lastFm:
      world.discovery.getSimilarArtists.mock.calls.length +
      world.discovery.getTopTracksForArtist.mock.calls.length,
  };
}

describe('Discover by artist allocation', () => {
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  it.each([
    [12, 48],
    [12, 49],
    [12, 50],
    [11, 44],
    [11, 45],
    [11, 50],
    [9, 45],
    [9, 46],
    [7, 50],
    [3, 50],
  ])(
    'with %i matched artists delivers all %i requested songs',
    async (artists, targetTrackCount) => {
      const world = worldWith({ similar: SIMILAR.slice(0, artists) });

      const playlist = await generate(world, { targetTrackCount });

      expect(playlist.tracks).toHaveLength(targetTrackCount);
      const counts = perArtist(playlist.tracks);
      expect(counts.size).toBe(artists);
      expect(counts.has(SEED)).toBe(false);
      expect(Math.max(...counts.values())).toBeLessThanOrEqual(
        Math.ceil(targetTrackCount / artists),
      );
    },
  );

  it('stays inside the bounded work plan of the requested songs', async () => {
    const world = worldWith();

    await generate(world, { targetTrackCount: 50 });

    const plan = planCoverageFirstBoundedWork({
      totalNeeded: 50,
      sourceCount: 12,
    });
    expect(world.catalog.resolveTrack.mock.calls.length).toBeLessThanOrEqual(
      plan.maxTrackResolutions,
    );
    expect(world.catalog.searchTracks.mock.calls.length).toBeLessThanOrEqual(
      plan.maxFallbackSearches,
    );
  });
});

describe('Discover by artist with a maximum of artists', () => {
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  it.each([2, 3, 5, 8, 11])(
    'matches, charts and credits no more than %i artists',
    async (maxArtists) => {
      const world = worldWith();

      const playlist = await generate(world, { maxArtists });

      expect(perArtist(playlist.tracks).size).toBeLessThanOrEqual(maxArtists);
      expect(playlist.tracks).toHaveLength(30);
      expect(searchedArtists(world)).toHaveLength(maxArtists);
      expect(world.discovery.getTopTracksForArtist).toHaveBeenCalledTimes(
        maxArtists,
      );
      expect(world.discovery.getSimilarArtists).toHaveBeenCalledTimes(1);
      expect(world.discovery.getSimilarArtists).toHaveBeenCalledWith(SEED, 40);
    },
  );

  it('sends fewer provider requests than the same list without a maximum', async () => {
    const open = worldWith();
    const capped = worldWith();

    await generate(open);
    await generate(capped, { maxArtists: 5 });

    expect(requestCounts(capped).spotify).toBeLessThan(
      requestCounts(open).spotify,
    );
    expect(requestCounts(capped).lastFm).toBeLessThan(
      requestCounts(open).lastFm,
    );
  });

  it.each([
    [30, 12],
    [5, 5],
    [50, 12],
  ])(
    'behaves like no maximum when %i songs allow at most the %i artists already used',
    async (targetTrackCount, maxArtists) => {
      const open = worldWith();
      const capped = worldWith();
      jest.spyOn(Math, 'random').mockReturnValue(0.42);

      const without = await generate(open, { targetTrackCount });
      const withMax = await generate(capped, { targetTrackCount, maxArtists });

      const names = (tracks: readonly Track[]) =>
        tracks.map((track) => track.name);
      expect(names(withMax.tracks)).toEqual(names(without.tracks));
      expect(searchedArtists(capped)).toEqual(searchedArtists(open));
      expect(requestCounts(capped)).toEqual(requestCounts(open));
      jest.restoreAllMocks();
    },
  );

  it('records the maximum in the recipe only when the request sets one', async () => {
    const capped = await generate(worldWith(), { maxArtists: 4 });
    const open = await generate(worldWith());

    expect(capped.generation).toMatchObject({
      kind: 'discover_artist',
      targetTrackCount: 30,
      maxArtists: 4,
    });
    expect(open.generation).not.toHaveProperty('maxArtists');
  });

  it('returns fewer songs rather than adding artists when catalogs are short', async () => {
    const world = worldWith({ songsPerArtist: 6 });

    const playlist = await generate(world, {
      targetTrackCount: 50,
      maxArtists: 3,
    });

    expect(perArtist(playlist.tracks).size).toBe(3);
    expect(playlist.tracks).toHaveLength(18);
  });

  it('keeps an excluded artist inside the maximum without crediting their songs', async () => {
    const open = worldWith();
    await generate(open, { maxArtists: 3 });
    const [excluded] = searchedArtists(open);
    const world = worldWith();

    const playlist = await generate(world, {
      maxArtists: 3,
      exclusions: { artists: [excluded], tracks: [] },
    });

    const counts = perArtist(playlist.tracks);
    expect(counts.has(excluded)).toBe(false);
    expect(counts.size).toBe(2);
    expect(searchedArtists(world)).toHaveLength(3);
  });

  it('applies an artist filter before counting toward the maximum', async () => {
    const singers = SIMILAR.filter((_, index) => index % 2 === 0);
    const world = worldWith({
      artistTags: Object.fromEntries(
        singers.map((name) => [
          name,
          [{ name: 'female vocalists', count: 100 }],
        ]),
      ),
    });

    const playlist = await generate(world, {
      maxArtists: 3,
      filters: { femaleVocals: true },
    });

    const credited = [...perArtist(playlist.tracks).keys()];
    expect(credited).toHaveLength(3);
    expect(singers).toEqual(expect.arrayContaining(credited));
  });

  it('keeps the maximum with release and live filters', async () => {
    const releases = Object.fromEntries(
      SIMILAR.flatMap((name) =>
        titles(name, 10).map((title) => [title, { releaseDate: '1995-05-01' }]),
      ),
    );
    const world = createWorld({
      artists: [SEED],
      similarArtists: SIMILAR,
      artistCharts: Object.fromEntries(
        SIMILAR.map((name) => [name, titles(name, 10)]),
      ),
      releases,
    });

    const playlist = await generate(world, {
      targetTrackCount: 12,
      maxArtists: 4,
      filters: {
        releaseRange: { fromYear: 1990, toYear: 1999 },
        excludeLive: true,
      },
    });

    expect(playlist.tracks.length).toBeGreaterThan(0);
    expect(perArtist(playlist.tracks).size).toBeLessThanOrEqual(4);
  });

  it('fails as before when fewer than two artists can be matched', async () => {
    const world = createWorld({
      artists: [SEED],
      similarArtists: SIMILAR.slice(0, 3),
      artistCharts: { [SIMILAR[0]]: titles(SIMILAR[0], 5) },
    });
    const search = world.catalog.searchArtists.getMockImplementation()!;
    world.catalog.searchArtists.mockImplementation((name, limit) =>
      name === SIMILAR[0] ? search(name, limit) : Promise.resolve([]),
    );

    await expect(generate(world, { maxArtists: 2 })).rejects.toMatchObject({
      code: 'DISCOVER_RESOLVE_FAILED',
    });
  });

  it('reports preparation progress against the capped artist count', async () => {
    const world = worldWith();
    const onProgress = jest.fn();

    await playlists(world).execute(request(world, { maxArtists: 4 }), {
      onProgress,
    });

    const preparation = onProgress.mock.calls
      .map(([event]) => event as { phase: string; total: number })
      .filter((event) => event.phase === 'resolving_seeds');
    expect(Math.max(...preparation.map((event) => event.total))).toBe(5);
  });

  it('stops on a Spotify quota stop raised while generating', async () => {
    const stop = new SpotifyQuotaStopError(
      'Spotify is limiting requests.',
      'SPOTIFY_RATE_LIMITED',
      { retryAfterSeconds: 30, retryAfterSource: 'spotify', reason: 'test' },
      'rate_limit',
    );
    const world = worldWith();
    world.catalog.resolveTrack.mockRejectedValue(stop);

    await expect(generate(world, { maxArtists: 3 })).rejects.toBe(stop);
    expect(world.catalog.resolveTrack).toHaveBeenCalledTimes(1);
  });

  it('stops matching artists once the generation is cancelled', async () => {
    const world = worldWith();
    const controller = new AbortController();
    const search = world.catalog.searchArtists.getMockImplementation()!;
    world.catalog.searchArtists.mockImplementation((name, limit) => {
      controller.abort();
      return search(name, limit);
    });

    await expect(
      runCancellable(controller.signal, () =>
        generate(world, { maxArtists: 3 }),
      ),
    ).rejects.toThrow(GenerationCancelledError);

    expect(world.catalog.resolveTrack).not.toHaveBeenCalled();
  });
});

describe('Discover by artist with more artists than the default', () => {
  const MANY = numbered('Peer', 60);

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  it.each([13, 30, 50])(
    'spreads 50 songs over %i artists with one similar lookup',
    async (maxArtists) => {
      const world = worldWith({ similar: MANY });

      const playlist = await generate(world, {
        targetTrackCount: 50,
        maxArtists,
      });

      expect(playlist.tracks).toHaveLength(50);
      expect(perArtist(playlist.tracks).size).toBe(maxArtists);
      expect(searchedArtists(world)).toHaveLength(maxArtists);
      expect(world.discovery.getSimilarArtists).toHaveBeenCalledTimes(1);
      expect(world.discovery.getSimilarArtists).toHaveBeenCalledWith(SEED, 100);
      expect(playlist.generation).toMatchObject({ maxArtists });
    },
  );

  it('keeps 12 artists for 50 songs when no maximum is set', async () => {
    const world = worldWith({ similar: MANY });

    const playlist = await generate(world, { targetTrackCount: 50 });

    expect(perArtist(playlist.tracks).size).toBe(12);
    expect(world.discovery.getSimilarArtists).toHaveBeenCalledWith(SEED, 40);
  });

  it('fills the songs from fewer artists when not enough match', async () => {
    const world = worldWith({ similar: MANY.slice(0, 20) });

    const playlist = await generate(world, {
      targetTrackCount: 50,
      maxArtists: 50,
    });

    expect(playlist.tracks).toHaveLength(50);
    expect(perArtist(playlist.tracks).size).toBe(20);
  });

  it('stays inside the bounded work plan with 50 artists', async () => {
    const world = worldWith({ similar: MANY, songsPerArtist: 3 });

    await generate(world, { targetTrackCount: 50, maxArtists: 50 });

    const plan = planCoverageFirstBoundedWork({
      totalNeeded: 50,
      sourceCount: 50,
    });
    expect(world.catalog.resolveTrack.mock.calls.length).toBeLessThanOrEqual(
      plan.maxTrackResolutions,
    );
    expect(world.catalog.searchTracks.mock.calls.length).toBeLessThanOrEqual(
      plan.maxFallbackSearches,
    );
  });
});
