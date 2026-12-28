import { Logger } from '@nestjs/common';
import {
  GenerateDiscoverRequestSchema,
  PopularityMode,
} from '@melofuse/contracts';
import type { HeldArtists } from '@/domain/ai/ai-artist-limit';
import * as timeBudget from '@/application/services/discover-artist-time-budget';
import { withinGenerationDeadline } from '@/application/services/generation-cancellation';
import { DEFAULT_DISCOVER_ARTISTS } from '@/domain/constants';
import { GenerationDeadlineExceededError } from '@/domain/errors/generation-deadline-exceeded.error';
import { GENERATION_DEADLINE_MS } from '@/application/services/generation-deadline.policy';
import type { GeneratedPlaylist } from '@/domain/playlist/generated-playlist';
import {
  createWorld,
  numbered,
  titles,
  type World,
} from './generation-harness.testing';
import { GeneratePlaylistUseCase } from './generate-playlist.use-case';

const SEEDS = ['Alpha', 'Bravo', 'Cedar', 'Delta'];
const PEERS_PER_SEED = 60;
const SLOW_MS = 2_500;

const peersOf = (seed: string) => numbered(`${seed}peer`, PEERS_PER_SEED);

function worldWith({
  latencyMs,
  seeds = SEEDS.slice(0, 1),
  peers = peersOf,
}: {
  latencyMs?: number;
  seeds?: string[];
  peers?: (seed: string) => string[];
} = {}) {
  const names = seeds.flatMap((seed) => [seed, ...peers(seed)]);
  const world = createWorld(
    {
      artists: seeds,
      artistCharts: Object.fromEntries(
        names.map((name) => [name, titles(name, 6)]),
      ),
    },
    { rateLimited: true, spotifyLatencyMs: latencyMs },
  );
  world.discovery.getSimilarArtists.mockImplementation((...args: unknown[]) =>
    Promise.resolve(peers(String(args[0])).map((name) => ({ name, match: 1 }))),
  );
  return world;
}

function generate(
  world: World,
  overrides: Record<string, unknown> = {},
  seed = SEEDS[0],
  timeAlreadySpentMs = 0,
  heldArtists?: HeldArtists,
): Promise<GeneratedPlaylist> {
  const request = GenerateDiscoverRequestSchema.parse({
    kind: 'discover_artist',
    artistId: world.artistId(seed),
    artist: world.snapshot(seed),
    targetTrackCount: 50,
    popularity: PopularityMode.BALANCED,
    orderMode: 'artist',
    ...overrides,
  });
  const playlists = new GeneratePlaylistUseCase(
    world.artistMix,
    world.genreMix,
    world.discover,
  );

  return withinGenerationDeadline(async () => {
    if (timeAlreadySpentMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, timeAlreadySpentMs));
    }
    return playlists.execute(request, { heldArtists });
  });
}

async function settle<T>(run: Promise<T>) {
  const startedAt = Date.now();
  let elapsedMs = 0;
  const timed = run.finally(() => {
    elapsedMs = Date.now() - startedAt;
  });
  timed.catch(() => undefined);
  await jest.runAllTimersAsync();

  return { value: await timed, elapsedMs };
}

const artistsIn = (playlist: GeneratedPlaylist) =>
  new Set(playlist.tracks.map((track) => track.artistName)).size;

const searchedArtists = (world: World) =>
  world.catalog.searchArtists.mock.calls.length;

const heldPeers = (
  world: World,
  count: number,
  fillsLimit: boolean,
): HeldArtists => ({
  artists: peersOf(SEEDS[0])
    .slice(0, count)
    .map((name) => ({ id: world.artistId(name), name })),
  fillsLimit,
});

describe('Discover by artist running out of time', () => {
  let log: jest.SpyInstance;

  const budgetEvents = () =>
    log.mock.calls
      .map(([message]) => String(message))
      .filter((message) => message.includes('discover.artist_time_budget'))
      .map((message) => JSON.parse(message) as Record<string, unknown>);

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick'] });
    Logger.overrideLogger(false);
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('reaches 50 artists when the provider answers quickly', async () => {
    const world = worldWith({ latencyMs: 100 });

    const { value } = await settle(generate(world, { maxArtists: 50 }));

    expect(value.tracks).toHaveLength(50);
    expect(artistsIn(value)).toBe(50);
    expect(budgetEvents()).toEqual([]);
  });

  it('takes fewer artists from a slow provider and still delivers every song', async () => {
    const world = worldWith({ latencyMs: SLOW_MS });

    const { value, elapsedMs } = await settle(
      generate(world, { maxArtists: 50 }),
    );

    expect(value.tracks).toHaveLength(50);
    expect(artistsIn(value)).toBeGreaterThanOrEqual(DEFAULT_DISCOVER_ARTISTS);
    expect(artistsIn(value)).toBeLessThan(50);
    expect(elapsedMs).toBeLessThan(GENERATION_DEADLINE_MS);
    expect(value.generation).toMatchObject({ maxArtists: 50 });
    expect(budgetEvents()).toEqual([
      {
        event: 'discover.artist_time_budget',
        requested: 50,
        resolved: artistsIn(value),
      },
    ]);
  });

  it('would miss the deadline on that provider without the budget', async () => {
    jest.spyOn(timeBudget, 'isDiscoverArtistTimeSpent').mockReturnValue(false);
    const world = worldWith({ latencyMs: SLOW_MS });

    await expect(settle(generate(world, { maxArtists: 50 }))).rejects.toThrow(
      GenerationDeadlineExceededError,
    );
  });

  it('keeps the default artist count when the budget is already spent', async () => {
    const world = worldWith({ latencyMs: 100 });

    const { value } = await settle(
      generate(
        world,
        { maxArtists: 50 },
        SEEDS[0],
        timeBudget.DISCOVER_ARTIST_TIME_BUDGET_MS,
      ),
    );

    expect(value.tracks).toHaveLength(50);
    expect(artistsIn(value)).toBe(DEFAULT_DISCOVER_ARTISTS);
    expect(searchedArtists(world)).toBe(DEFAULT_DISCOVER_ARTISTS);
  });

  it('stops in the middle of a run of unmatched artists', async () => {
    const matched = numbered('Found', DEFAULT_DISCOVER_ARTISTS);
    const world = worldWith({ latencyMs: 100, peers: () => matched });
    world.discovery.getSimilarArtists.mockImplementation(() =>
      Promise.resolve(
        [...matched, ...numbered('Missing', 80)].map((name) => ({
          name,
          match: 1,
        })),
      ),
    );

    await settle(
      generate(
        world,
        { maxArtists: 50 },
        SEEDS[0],
        timeBudget.DISCOVER_ARTIST_TIME_BUDGET_MS - 20_000,
      ),
    );

    expect(searchedArtists(world)).toBeGreaterThan(DEFAULT_DISCOVER_ARTISTS);
    expect(searchedArtists(world)).toBeLessThan(DEFAULT_DISCOVER_ARTISTS + 80);
  });

  it.each([{}, { maxArtists: DEFAULT_DISCOVER_ARTISTS }, { maxArtists: 5 }])(
    'does not change %o when time is short',
    async (overrides) => {
      jest.spyOn(Math, 'random').mockReturnValue(0.5);
      const run = async (spentMs: number) => {
        const world = worldWith({ latencyMs: 100 });
        const { value } = await settle(
          generate(world, overrides, SEEDS[0], spentMs),
        );
        return {
          tracks: value.tracks.map(
            (track) => `${track.artistName} - ${track.name}`,
          ),
          searched: searchedArtists(world),
        };
      };

      await expect(
        run(timeBudget.DISCOVER_ARTIST_TIME_BUDGET_MS),
      ).resolves.toEqual(await run(0));
    },
  );

  it('keeps to the budget while reaching past held artists', async () => {
    const world = worldWith({ latencyMs: SLOW_MS });

    const { value, elapsedMs } = await settle(
      generate(
        world,
        { maxArtists: 40 },
        SEEDS[0],
        0,
        heldPeers(world, 10, false),
      ),
    );

    expect(value.tracks).toHaveLength(50);
    expect(artistsIn(value)).toBeGreaterThanOrEqual(DEFAULT_DISCOVER_ARTISTS);
    expect(artistsIn(value)).toBeLessThan(50);
    expect(elapsedMs).toBeLessThan(GENERATION_DEADLINE_MS);
    expect(budgetEvents()).toEqual([
      expect.objectContaining({ requested: 40 }),
    ]);
  });

  it.each([10, 50])(
    'delivers from %i artists that fill the limit on a slow provider without searching for any',
    async (count) => {
      const world = worldWith({ latencyMs: SLOW_MS });

      const { value, elapsedMs } = await settle(
        generate(
          world,
          { maxArtists: count },
          SEEDS[0],
          0,
          heldPeers(world, count, true),
        ),
      );

      expect(value.tracks).toHaveLength(50);
      expect(artistsIn(value)).toBe(count);
      expect(elapsedMs).toBeLessThan(GENERATION_DEADLINE_MS);
      expect(searchedArtists(world)).toBe(0);
      expect(world.discovery.getSimilarArtists).not.toHaveBeenCalled();
    },
  );

  it('finishes long and regular generations that share the Spotify queue', async () => {
    const world = worldWith({ latencyMs: 600, seeds: SEEDS });
    const long = SEEDS.slice(0, 3);

    const { value } = await settle(
      Promise.all([
        ...long.map((seed) => generate(world, { maxArtists: 50 }, seed)),
        generate(world, {}, SEEDS[3]),
      ]),
    );
    const regular = value[long.length];

    expect(value.map((playlist) => playlist.tracks.length)).toEqual([
      50, 50, 50, 50,
    ]);
    for (const playlist of value.slice(0, long.length)) {
      expect(artistsIn(playlist)).toBeGreaterThanOrEqual(
        DEFAULT_DISCOVER_ARTISTS,
      );
      expect(artistsIn(playlist)).toBeLessThan(50);
    }
    expect(artistsIn(regular)).toBe(DEFAULT_DISCOVER_ARTISTS);
  });
});
