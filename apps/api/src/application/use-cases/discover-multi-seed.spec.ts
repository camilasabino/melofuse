import { Logger } from '@nestjs/common';
import {
  GenerateDiscoverRequestSchema,
  PopularityMode,
} from '@melofuse/contracts';
import { runCancellable } from '@/application/services/generation-cancellation';
import {
  GENERATION_METRICS_EVENT,
  measureGeneration,
} from '@/application/services/generation-metrics';
import { usageRecordFor } from '@/application/services/playlist-usage-record';
import { Artist } from '@/domain/artist/artist.entity';
import { DiscoveryProviderError } from '@/domain/errors/discovery-provider.error';
import { GenerationCancelledError } from '@/domain/errors/generation-cancelled.error';
import { toDurableGeneration } from '@/infrastructure/persistence/durable-recipe';
import { createWorld, titles, type World } from './generation-harness.testing';
import { GeneratePlaylistUseCase } from './generate-playlist.use-case';

const SEED = 'Sade';
const SECOND_SEED = 'Maxwell';
const SEEDS = [SEED, SECOND_SEED];
const NEIGHBORS = Array.from(
  { length: 30 },
  (_, index) => `Neighbor ${String(index + 1).padStart(2, '0')}`,
);

type Answers = Record<string, readonly string[]>;

function worldWith(answers: Answers, seeds: readonly string[] = SEEDS) {
  const neighbors = [...new Set(Object.values(answers).flat())].filter(
    (name) => !seeds.includes(name) && name.trim(),
  );
  const world = createWorld({
    artists: [...seeds],
    similarArtists: neighbors,
    artistCharts: Object.fromEntries(
      [...seeds, ...neighbors].map((name) => [name, titles(name, 10)]),
    ),
  });
  world.discovery.getSimilarArtists.mockImplementation(((name: string) =>
    Promise.resolve(
      (answers[name] ?? []).map((similar) => ({ name: similar, match: 1 })),
    )) as never);
  return world;
}

function request(
  world: World,
  seeds: readonly string[],
  overrides: Record<string, unknown> = {},
) {
  const [first, ...rest] = seeds.map((seed) => world.artistId(seed));
  return GenerateDiscoverRequestSchema.parse({
    kind: 'discover_artist',
    artistId: first,
    ...(rest.length > 0 ? { additionalArtistIds: rest } : {}),
    targetTrackCount: 12,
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

function generate(
  world: World,
  seeds: readonly string[] = SEEDS,
  overrides: Record<string, unknown> = {},
) {
  return playlists(world).execute(request(world, seeds, overrides));
}

function searchedArtists(world: World): string[] {
  return world.catalog.searchArtists.mock.calls.map(([name]) => name);
}

function similarLookups(world: World): string[] {
  return world.discovery.getSimilarArtists.mock.calls.map(
    (call: unknown[]) => call[0] as string,
  );
}

const DISJOINT: Answers = {
  [SEED]: NEIGHBORS.slice(0, 15),
  [SECOND_SEED]: NEIGHBORS.slice(15, 30),
};

beforeAll(() => {
  Logger.overrideLogger(false);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Discover by one artist', () => {
  it('keeps the requests, artist order and recipe of the single-seed flow', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.42);
    const world = worldWith(
      {
        [SEED]: [...NEIGHBORS.slice(0, 2), SEED, '   ', ...NEIGHBORS.slice(2)],
      },
      [SEED],
    );
    const onProgress = jest.fn();

    const playlist = await playlists(world).execute(request(world, [SEED]), {
      onProgress,
    });

    const picked = [1, 9, 24, 2, 10, 25, 11, 3, 4, 12, 26, 5].map(
      (rank) => NEIGHBORS[rank - 1],
    );
    const sorted = [...picked].sort((a, b) => a.localeCompare(b));
    expect(world.catalog.getArtistsByIds.mock.calls).toEqual([
      [[world.artistId(SEED)], { omitAbsent: true }],
    ]);
    expect(world.discovery.getSimilarArtists.mock.calls).toEqual([[SEED, 40]]);
    expect(world.spotify.requests).toEqual([
      `artists:${world.artistId(SEED)}`,
      ...picked.map((name) => `search:artist:${name}`),
      ...picked.map(
        (name) => `search:track:track:"${name} Song 10" artist:"${name}"`,
      ),
    ]);
    expect(playlist.tracks.map((track) => track.name)).toEqual(
      sorted.map((name) => `${name} Song 10`),
    );
    expect(playlist.name).toBe('Melofuse · Discover · Sade');
    expect(playlist.description).toBe(
      'In the orbit of Sade. Made with Melofuse.',
    );
    const seed = { id: world.artistId(SEED), name: SEED, imageUrl: null };
    expect(playlist.seeds).toEqual([{ type: 'artist', ...seed }]);
    expect(playlist.generation).toStrictEqual({
      version: 2,
      exclusions: { artists: [], tracks: [] },
      targetDurationMinutes: null,
      kind: 'discover_artist',
      targetTrackCount: 12,
      seed,
      filters: {
        region: null,
        femaleVocals: false,
        releaseRange: null,
        excludeLive: false,
      },
      popularity: 'balanced',
      orderMode: 'artist',
    });
    expect(
      onProgress.mock.calls
        .map(([event]) => event as { phase: string; total: number })
        .filter((event) => event.total === 13),
    ).toMatchObject(
      Array.from({ length: 14 }, (_, current) => ({
        phase: 'resolving_seeds',
        current,
      })),
    );
  });
});

describe('Discover by several artists', () => {
  it('looks every seed up once and takes similar artists from each in turn', async () => {
    const world = worldWith(DISJOINT);

    await generate(world);

    expect(world.catalog.getArtistsByIds.mock.calls).toEqual([
      [SEEDS.map((seed) => world.artistId(seed)), { omitAbsent: true }],
    ]);
    expect(similarLookups(world)).toEqual(SEEDS);
    expect(world.spotify.requests[0]).toBe(
      `artists:${SEEDS.map((seed) => world.artistId(seed)).join(',')}`,
    );
    expect(world.spotify.requests[1]).toMatch(/^search:/);
    const searched = searchedArtists(world);
    expect(searched).toHaveLength(12);
    expect(
      searched.map((name) => (DISJOINT[SEED].includes(name) ? 0 : 1)),
    ).toEqual(Array.from({ length: 12 }, (_, index) => index % 2));
  });

  it('names the seed artist Spotify no longer has', async () => {
    const world = worldWith(DISJOINT);

    await expect(
      playlists(world).execute(
        GenerateDiscoverRequestSchema.parse({
          ...request(world, [SEED]),
          additionalArtistIds: ['goneSeed'],
        }),
      ),
    ).rejects.toMatchObject({
      code: 'ARTIST_RESOLVE_FAILED',
      details: { id: 'goneSeed' },
    });
    expect(similarLookups(world)).toEqual([]);
  });

  it('matches shared artists first', async () => {
    const shared = NEIGHBORS.slice(20, 22);
    const world = worldWith({
      [SEED]: [...NEIGHBORS.slice(0, 5), ...shared],
      [SECOND_SEED]: [...NEIGHBORS.slice(10, 15), ...shared],
    });

    await generate(world, SEEDS, { maxArtists: 4 });

    expect(searchedArtists(world)).toEqual([
      shared[0],
      NEIGHBORS[0],
      NEIGHBORS[10],
      shared[1],
    ]);
  });

  it('never credits a seed, even when the seeds list each other', async () => {
    const world = worldWith({
      [SEED]: [SECOND_SEED, ...NEIGHBORS.slice(0, 4)],
      [SECOND_SEED]: [SEED, ...NEIGHBORS.slice(0, 4)],
    });

    const playlist = await generate(world);

    expect(searchedArtists(world)).not.toEqual(expect.arrayContaining([SEED]));
    expect(searchedArtists(world)).not.toEqual(
      expect.arrayContaining([SECOND_SEED]),
    );
    expect(new Set(playlist.tracks.map((track) => track.artistName))).toEqual(
      new Set(NEIGHBORS.slice(0, 4)),
    );
  });

  it('skips a similar name that resolves to a seed id', async () => {
    const alias = 'Maxwell Alias';
    const world = worldWith({
      [SEED]: [alias, ...NEIGHBORS.slice(0, 3)],
      [SECOND_SEED]: NEIGHBORS.slice(3, 6),
    });
    const search = world.catalog.searchArtists.getMockImplementation()!;
    world.catalog.searchArtists.mockImplementation(async (name, limit) => {
      if (name !== alias) {
        return search(name, limit);
      }
      const [seed] = await world.spotify.catalog.getArtistsByIds([
        world.artistId(SECOND_SEED),
      ]);
      return [Object.assign(Object.create(seed) as typeof seed, { name })];
    });

    await generate(world);

    expect(searchedArtists(world)).toContain(alias);
    expect(
      world.discovery.getTopTracksForArtist.mock.calls.map(
        ([artist]) => artist.name,
      ),
    ).not.toContain(alias);
  });

  it('records every seed in the name, recipe, durable recipe and usage', async () => {
    const world = worldWith(DISJOINT);

    const playlist = await generate(world);

    const seeds = SEEDS.map((name) => ({
      id: world.artistId(name),
      name,
      imageUrl: null,
    }));
    expect(playlist.name).toBe('Melofuse · Discover · Sade + Maxwell');
    expect(playlist.description).toBe(
      'In the orbit of Sade and Maxwell. Made with Melofuse.',
    );
    expect(playlist.seeds).toEqual(
      seeds.map((seed) => ({ type: 'artist', ...seed })),
    );
    expect(playlist.generation).toMatchObject({
      seed: seeds[0],
      additionalSeeds: [{ id: seeds[1].id, name: SECOND_SEED }],
    });
    expect(toDurableGeneration(playlist.generation)).toMatchObject({
      seed: { id: seeds[0].id, name: SEED },
      additionalSeeds: [{ id: seeds[1].id, name: SECOND_SEED }],
    });
    expect(usageRecordFor(playlist)).toEqual({
      kind: 'artist',
      seeds: seeds.map(({ id, name }) => ({
        kind: 'artist',
        seedKey: id,
        name,
      })),
    });
  });

  it('keeps provider images of additional seeds out of the recipe', async () => {
    const world = worldWith(DISJOINT);
    const imageFor = (name: string) => `https://images.example/${name}`;
    const lookup = world.catalog.getArtistsByIds.getMockImplementation()!;
    world.catalog.getArtistsByIds.mockImplementation(async (ids) =>
      (await lookup(ids)).map((artist) =>
        Artist.create({
          id: artist.id,
          name: artist.name,
          imageUrl: imageFor(artist.name),
        }),
      ),
    );

    const playlist = await generate(world);

    expect(playlist.seeds).toMatchObject(
      SEEDS.map((name) => ({ name, imageUrl: imageFor(name) })),
    );
    expect(playlist.generation).toMatchObject({
      seed: { imageUrl: imageFor(SEED) },
    });
    expect(playlist.generation).not.toHaveProperty(
      'additionalSeeds.0.imageUrl',
    );
  });

  it('accepts a maximum below the number of seeds', async () => {
    const seeds = [SEED, SECOND_SEED, 'Aaliyah', 'Erykah Badu'];
    const world = worldWith(
      Object.fromEntries(
        seeds.map((seed, index) => [
          seed,
          NEIGHBORS.slice(index * 5, index * 5 + 5),
        ]),
      ),
      seeds,
    );

    const playlist = await generate(world, seeds, { maxArtists: 2 });

    expect(searchedArtists(world)).toEqual([NEIGHBORS[0], NEIGHBORS[5]]);
    expect(new Set(playlist.tracks.map((track) => track.artistName)).size).toBe(
      2,
    );
    expect(playlist.generation).toMatchObject({ maxArtists: 2 });
    expect(playlist.seeds).toHaveLength(4);
  });

  it('counts one preparation step per seed and per matched artist', async () => {
    const world = worldWith(DISJOINT);
    const onProgress = jest.fn();

    await playlists(world).execute(request(world, SEEDS, { maxArtists: 3 }), {
      onProgress,
    });

    expect(
      onProgress.mock.calls
        .map(([event]) => event as { current: number; total: number })
        .filter((event) => event.total === 5)
        .map((event) => event.current),
    ).toEqual([0, 2, 3, 4, 5]);
  });

  it('fails on a seed id that does not resolve, before asking Last.fm', async () => {
    const world = worldWith(DISJOINT);
    const lookup = world.catalog.getArtistsByIds.getMockImplementation()!;
    world.catalog.getArtistsByIds.mockImplementation(async (ids) =>
      (await lookup(ids)).filter(
        (artist) => artist.id.getValue() !== world.artistId(SECOND_SEED),
      ),
    );

    await expect(generate(world)).rejects.toMatchObject({
      code: 'ARTIST_RESOLVE_FAILED',
      details: { id: world.artistId(SECOND_SEED) },
    });
    expect(world.discovery.getSimilarArtists).not.toHaveBeenCalled();
  });

  it('names the seed a batch answers nothing for', async () => {
    const world = worldWith(DISJOINT);

    await expect(
      generate(world, SEEDS, { additionalArtistIds: ['gone'] }),
    ).rejects.toMatchObject({
      code: 'ARTIST_RESOLVE_FAILED',
      details: { id: 'gone' },
    });
    expect(world.spotify.requests).toHaveLength(1);
    expect(world.discovery.getSimilarArtists).not.toHaveBeenCalled();
  });

  it('continues with the other seeds when one has no similar artists', async () => {
    const world = worldWith({ [SECOND_SEED]: NEIGHBORS.slice(0, 4) });

    const playlist = await generate(world);

    expect(searchedArtists(world)).toEqual(NEIGHBORS.slice(0, 4));
    expect(playlist.seeds).toHaveLength(2);
  });

  it('requires the minimum over the merged answers', async () => {
    const enough = worldWith({
      [SEED]: [NEIGHBORS[0]],
      [SECOND_SEED]: [NEIGHBORS[1]],
    });
    const short = worldWith({ [SEED]: [NEIGHBORS[0]] });

    await expect(generate(enough)).resolves.toBeDefined();
    await expect(generate(short)).rejects.toMatchObject({
      code: 'DISCOVER_NOT_ENOUGH_SIMILAR',
      details: { seed: 'Sade, Maxwell', found: 1 },
    });
  });

  it('fails when the similar artists of a later seed cannot be loaded', async () => {
    const world = worldWith(DISJOINT);
    world.discovery.getSimilarArtists
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('socket closed'));

    await expect(generate(world)).rejects.toMatchObject({
      code: 'LASTFM_SIMILAR_FAILED',
    });
    expect(searchedArtists(world)).toEqual([]);
  });

  it.each([
    [
      'a Last.fm rate limit',
      new DiscoveryProviderError({
        operation: 'artist.getSimilar',
        httpStatus: 429,
        lastFmErrorCode: 29,
        category: 'rate_limited',
        retryable: false,
      }),
    ],
    ['a cancellation', new GenerationCancelledError()],
  ])('propagates %s from a later seed lookup', async (_case, failure) => {
    const world = worldWith(DISJOINT);
    world.discovery.getSimilarArtists
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(failure);

    await expect(
      runCancellable(new AbortController().signal, () => generate(world)),
    ).rejects.toBe(failure);
    expect(searchedArtists(world)).toEqual([]);
  });

  it('reports the number of seeds in the generation metrics', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const world = worldWith(DISJOINT);

    await measureGeneration('discover_artist', () => generate(world));

    const metrics = log.mock.calls
      .map(([line]) => JSON.parse(String(line)) as Record<string, unknown>)
      .find((line) => line.event === GENERATION_METRICS_EVENT);
    expect(metrics).toMatchObject({ seedCount: 2 });
  });
});
