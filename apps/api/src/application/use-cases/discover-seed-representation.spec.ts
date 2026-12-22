import { Logger } from '@nestjs/common';
import {
  GenerateDiscoverRequestSchema,
  PopularityMode,
} from '@melofuse/contracts';
import { orderBySimilarityRankingBands } from '@/domain/discovery/similar-artist-ranking-bands';
import { spotifyArtist } from '@/infrastructure/spotify/spotify-catalog.fake.testing';
import { createWorld, titles, type World } from './generation-harness.testing';
import { GeneratePlaylistUseCase } from './generate-playlist.use-case';

const SEEDS = ['Sade', 'Maxwell', 'Aaliyah'];

function lane(prefix: string, length: number): string[] {
  return Array.from(
    { length },
    (_, index) => `${prefix} ${String(index + 1).padStart(2, '0')}`,
  );
}

type WorldShape = {
  seeds?: readonly string[];
  ambiguous?: readonly string[];
  unresolvable?: readonly string[];
  artistTags?: Record<string, { name: string; count: number }[]>;
  releases?: Record<
    string,
    { releaseDate: string; releaseDatePrecision: 'day' }
  >;
};

function worldWith(
  answers: readonly (readonly string[])[],
  {
    seeds = SEEDS.slice(0, answers.length),
    ambiguous = [],
    unresolvable = [],
    artistTags,
    releases,
  }: WorldShape = {},
) {
  const neighbors = [...new Set(answers.flat())];
  const world = createWorld({
    artists: [...seeds],
    similarArtists: neighbors,
    artistCharts: Object.fromEntries(
      neighbors.map((name) => [name, titles(name, 30)]),
    ),
    unresolvable: new Set(unresolvable.flatMap((name) => titles(name, 30))),
    artistTags,
    releases,
  });
  for (const name of ambiguous) {
    world.spotify.addArtist(spotifyArtist(name));
  }
  world.discovery.getSimilarArtists.mockImplementation(((name: string) =>
    Promise.resolve(
      (answers[seeds.indexOf(name)] ?? []).map((similar) => ({
        name: similar,
        match: 1,
      })),
    )) as never);
  return world;
}

function generate(world: World, overrides: Record<string, unknown> = {}) {
  const { seeds = SEEDS, ...settings } = overrides;
  const [artistId, ...additionalArtistIds] = (seeds as string[]).map((seed) =>
    world.artistId(seed),
  );
  const playlists = new GeneratePlaylistUseCase(
    world.artistMix,
    world.genreMix,
    world.discover,
  );
  const request = GenerateDiscoverRequestSchema.parse({
    kind: 'discover_artist',
    artistId,
    ...(additionalArtistIds.length > 0 ? { additionalArtistIds } : {}),
    targetTrackCount: 10,
    popularity: PopularityMode.BALANCED,
    orderMode: 'artist',
    ...settings,
  });
  return playlists.execute(request);
}

function searchedArtists(world: World): string[] {
  return world.catalog.searchArtists.mock.calls.map(([name]) => name);
}

function chartedArtists(world: World): string[] {
  return world.discovery.getTopTracksForArtist.mock.calls.map(
    ([artist]) => artist.name,
  );
}

function startingWith(names: readonly string[], prefix: string): string[] {
  return names.filter((name) => name.startsWith(prefix));
}

function resolvesFor(world: World, artistName: string): number {
  return world.catalog.resolveTrack.mock.calls.filter(
    ([name]) => name === artistName,
  ).length;
}

function inQueueOrder(names: readonly string[]): string[] {
  return orderBySimilarityRankingBands(
    names.map((name) => ({ name, match: 1 })),
  ).map(({ name }) => name);
}

const A = lane('Ada', 20);
const B = lane('Bea', 20);
const C = lane('Cyn', 20);
const A_QUEUE = inQueueOrder(A);
const B_QUEUE = inQueueOrder(B);
const C_QUEUE = inQueueOrder(C);

beforeAll(() => {
  Logger.overrideLogger(false);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Discover seed representation', () => {
  it('lets a seed keep its turn until one of its artists is identified', async () => {
    const world = worldWith([A, B, C], { ambiguous: C_QUEUE.slice(0, 5) });

    await generate(world);

    const charted = chartedArtists(world);
    expect(charted).toHaveLength(10);
    expect(startingWith(charted, 'Ada')).toHaveLength(4);
    expect(startingWith(charted, 'Bea')).toHaveLength(3);
    expect(startingWith(charted, 'Cyn')).toEqual(C_QUEUE.slice(5, 8));
  });

  it('takes turns over uneven answers, shared artists first', async () => {
    const shared = 'Duo 01';
    const first = [A[0], shared, A[1], A[2]];
    const world = worldWith([first, [shared, B[0]]]);
    const own = inQueueOrder(first).filter((name) => name !== shared);

    await generate(world, { seeds: SEEDS.slice(0, 2) });

    expect(searchedArtists(world)).toEqual([
      shared,
      own[0],
      B[0],
      own[1],
      own[2],
    ]);
  });

  it('gives up a seed after ten consecutive unidentified candidates', async () => {
    const world = worldWith([A, B, C], { ambiguous: C });

    const playlist = await generate(world);

    expect(startingWith(searchedArtists(world), 'Cyn')).toEqual(
      C_QUEUE.slice(0, 10),
    );
    expect(startingWith(chartedArtists(world), 'Cyn')).toEqual([]);
    expect(chartedArtists(world)).toHaveLength(10);
    expect(playlist.tracks).toHaveLength(10);
  });

  it('restarts the count of a seed on each identified artist', async () => {
    const world = worldWith([A, C], {
      seeds: SEEDS.slice(0, 2),
      ambiguous: [...C_QUEUE.slice(0, 9), ...C_QUEUE.slice(10, 19)],
    });

    await generate(world, { seeds: SEEDS.slice(0, 2) });

    expect(startingWith(chartedArtists(world), 'Cyn')).toEqual([
      C_QUEUE[9],
      C_QUEUE[19],
    ]);
  });

  it('counts a name that resolves to an artist already taken', async () => {
    const aliases = lane('Ali', 12);
    const world = worldWith([A, aliases], {
      seeds: SEEDS.slice(0, 2),
    });
    const [taken] = await world.spotify.catalog.getArtistsByIds([
      world.artistId(SEEDS[0]),
    ]);
    const search = world.catalog.searchArtists.getMockImplementation()!;
    world.catalog.searchArtists.mockImplementation(async (name, limit) =>
      aliases.includes(name)
        ? [Object.assign(Object.create(taken) as typeof taken, { name })]
        : search(name, limit),
    );

    await generate(world, { seeds: SEEDS.slice(0, 2) });

    expect(startingWith(searchedArtists(world), 'Ali')).toEqual(
      inQueueOrder(aliases).slice(0, 10),
    );
  });

  it('walks past any number of unidentified candidates when there is one seed', async () => {
    const world = worldWith([C], { ambiguous: C_QUEUE.slice(0, 15) });

    await generate(world, { seeds: SEEDS.slice(0, 1) });

    expect(searchedArtists(world)).toEqual(C_QUEUE);
    expect(chartedArtists(world)).toEqual(C_QUEUE.slice(15));
  });

  it('does not give up the only seed that has candidates', async () => {
    const world = worldWith([[], C], {
      seeds: SEEDS.slice(0, 2),
      ambiguous: C_QUEUE.slice(0, 15),
    });

    await generate(world, { seeds: SEEDS.slice(0, 2) });

    expect(chartedArtists(world)).toEqual(C_QUEUE.slice(15));
  });

  it('hands the rest of a limited seed share to the others', async () => {
    const world = worldWith([A, B, C.slice(0, 1)]);

    const playlist = await generate(world);

    const charted = chartedArtists(world);
    expect(charted).toHaveLength(10);
    expect(startingWith(charted, 'Cyn')).toEqual([C[0]]);
    expect(playlist.tracks).toHaveLength(10);
  });

  it('holds a maximum below the number of seeds, first turns first', async () => {
    const world = worldWith([A, B, C], { ambiguous: A_QUEUE.slice(0, 2) });

    await generate(world, { maxArtists: 2 });

    expect(chartedArtists(world)).toEqual([A_QUEUE[2], B_QUEUE[0]]);
  });

  it('spends neither a turn nor a miss on a filtered artist', async () => {
    const female = [{ name: 'female vocalists', count: 100 }];
    const world = worldWith([A, C], {
      seeds: SEEDS.slice(0, 2),
      artistTags: Object.fromEntries(
        [...A, ...C_QUEUE.slice(12)].map((name) => [name, female]),
      ),
    });

    await generate(world, {
      seeds: SEEDS.slice(0, 2),
      maxArtists: 4,
      filters: {
        region: null,
        femaleVocals: true,
        releaseRange: null,
        excludeLive: false,
      },
    });

    const expected = [A_QUEUE[0], C_QUEUE[12], A_QUEUE[1], C_QUEUE[13]];
    expect(chartedArtists(world)).toEqual(expected);
    expect(searchedArtists(world)).toEqual(expected);
  });

  it('fails the generation on an unavailable catalog instead of counting a miss', async () => {
    const world = worldWith([A, C], { seeds: SEEDS.slice(0, 2) });
    world.spotify.on(`search:artist:${C_QUEUE[0]}`, { status: 503 });

    await expect(
      generate(world, { seeds: SEEDS.slice(0, 2) }),
    ).rejects.toMatchObject({ code: 'CATALOG_UNAVAILABLE' });
  });
});

describe('Discover source without resolvable songs', () => {
  const NEIGHBORS = A.slice(0, 4);
  const [DEAD] = NEIGHBORS;

  function chartRequests(world: World, status: number): void {
    world.spotify.on(
      (request) =>
        String(request.params.q).includes(`artist:"${DEAD}"`) &&
        String(request.params.q).startsWith('track:'),
      { status },
    );
  }

  function discover(world: World, overrides: Record<string, unknown> = {}) {
    return generate(world, {
      seeds: SEEDS.slice(0, 1),
      targetTrackCount: 30,
      ...overrides,
    });
  }

  it('stops after five misses, tries one search page and fills the slot', async () => {
    const world = worldWith([NEIGHBORS], { unresolvable: [DEAD] });

    const playlist = await discover(world);

    expect(resolvesFor(world, DEAD)).toBe(5);
    expect(
      world.catalog.searchTracks.mock.calls.map(([query]) => query),
    ).toEqual([`artist:"${DEAD}"`]);
    expect(playlist.tracks).toHaveLength(30);
    expect(playlist.tracks.map((track) => track.artistName)).not.toContain(
      DEAD,
    );
  });

  it('keeps trying a source whose songs exist but are filtered out', async () => {
    const world = worldWith([NEIGHBORS], {
      releases: Object.fromEntries(
        NEIGHBORS.flatMap((name) =>
          titles(name, 30).map((title) => [
            title,
            {
              releaseDate: name === DEAD ? '1990-01-01' : '2024-01-01',
              releaseDatePrecision: 'day' as const,
            },
          ]),
        ),
      ),
    });

    await discover(world, {
      filters: {
        region: null,
        femaleVocals: false,
        releaseRange: { fromYear: 2020 },
        excludeLive: false,
      },
    });

    expect(resolvesFor(world, DEAD)).toBeGreaterThan(5);
  });

  it('does not count a lookup Spotify refused as a miss', async () => {
    const world = worldWith([NEIGHBORS]);
    chartRequests(world, 408);

    await discover(world);

    expect(resolvesFor(world, DEAD)).toBeGreaterThan(5);
  });

  it('keeps trying a source that already has a song', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.999);
    const world = worldWith([NEIGHBORS]);
    const resolve = world.catalog.resolveTrack.getMockImplementation()!;
    let found = 0;
    world.catalog.resolveTrack.mockImplementation((artist, title, options) => {
      if (artist !== DEAD) {
        return resolve(artist, title, options);
      }
      found += 1;
      return found === 1
        ? resolve(artist, title, options)
        : Promise.resolve(null);
    });

    await discover(world);

    expect(resolvesFor(world, DEAD)).toBeGreaterThan(6);
  });

  it('leaves Artist Mix resolving past five misses', async () => {
    const world = worldWith([NEIGHBORS], { unresolvable: [DEAD] });

    await expect(
      world.artistMix.execute({
        kind: 'artist_mix',
        artistIds: [world.artistId(DEAD)],
        artists: [world.snapshot(DEAD)],
        tracksPerSeed: 3,
        popularity: PopularityMode.BALANCED,
      }),
    ).rejects.toMatchObject({ code: 'NO_TRACKS_FOUND' });

    expect(resolvesFor(world, DEAD)).toBeGreaterThan(5);
  });
});
