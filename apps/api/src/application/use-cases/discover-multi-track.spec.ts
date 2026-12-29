import {
  GenerateDiscoverRequestSchema,
  PlaylistGenerationSchema,
  PopularityMode,
} from '@melofuse/contracts';
import { usageRecordFor } from '@/application/services/playlist-usage-record';
import { DiscoveryProviderError } from '@/domain/errors/discovery-provider.error';
import { seedResolveAttemptLimit } from '@/domain/genre/catalog-resolve';
import type { SimilarTrackCandidate } from '@/domain/repositories/discovery-catalog.port';
import { toDurableGeneration } from '@/infrastructure/persistence/durable-recipe';
import {
  createWorld,
  numbered,
  titles,
  type World,
  type WorldInput,
} from './generation-harness.testing';

type Seed = { artist: string; title: string };

const SADE: Seed = { artist: 'Sade', title: 'Smooth Operator' };
const MAXWELL: Seed = { artist: 'Maxwell', title: 'Ascension' };
const SEAL: Seed = { artist: 'Seal', title: 'Crazy' };

function song(
  artistName: string,
  name: string,
  match = 1,
): SimilarTrackCandidate {
  return { artistName, name, match };
}

/** `count` songs, each by its own artist, so a song names the answer it is from. */
function lane(prefix: string, count: number, offset = 1) {
  return numbered(prefix, count, offset).map((artist) =>
    song(artist, `${artist} Tune`),
  );
}

type Setup = {
  seeds: readonly Seed[];
  answers: Record<string, SimilarTrackCandidate[]>;
  missing?: (candidate: SimilarTrackCandidate) => boolean;
  world?: WorldInput;
};

function setup({ seeds, answers, missing = () => false, world }: Setup) {
  const created = createWorld(world);
  for (const candidate of Object.values(answers).flat()) {
    if (!missing(candidate)) {
      created.track(candidate.artistName, candidate.name);
    }
  }
  const snapshots = seeds.map((seed) =>
    created.trackSnapshot(seed.artist, seed.title),
  );
  // Listed order is playcount order, so candidates are tried as written.
  created.discovery.getSimilarTracks.mockImplementation(((
    _artist: string,
    title: string,
  ) =>
    Promise.resolve(
      (answers[title] ?? []).map((candidate, index) => ({
        playcount: 1_000_000 - index,
        ...candidate,
      })),
    )) as never);

  const run = (targetTrackCount = 10) => {
    const [first, ...rest] = snapshots;
    return created.discover.execute(
      GenerateDiscoverRequestSchema.parse({
        kind: 'discover_track',
        trackId: first.id,
        track: first,
        ...(rest.length > 0 ? { additionalTracks: rest } : {}),
        targetTrackCount,
        popularity: PopularityMode.BALANCED,
      }),
    );
  };

  return { ...created, snapshots, run };
}

function sent(world: World): string[] {
  return world.resolveTrack.mock.calls.map(([, title]) => title);
}

function countBy(
  tracks: ReadonlyArray<{ artistName: string }>,
  prefix: string,
): number {
  return tracks.filter((track) => track.artistName.startsWith(prefix)).length;
}

// The highest roll leaves the familiarity shuffle in playcount order.
beforeEach(() => {
  jest.spyOn(Math, 'random').mockReturnValue(0.999999);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Discover from several songs', () => {
  it('asks once for every seed track and once per seed for its similar songs', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL, SEAL],
      answers: {
        [SADE.title]: lane('Alpha', 12),
        [MAXWELL.title]: lane('Bravo', 12),
        [SEAL.title]: lane('Delta', 12),
      },
    });

    const playlist = await world.run(12);

    expect(world.catalog.searchTracks).not.toHaveBeenCalled();
    expect(
      world.spotify.requests.filter((label) => label.startsWith('tracks:')),
    ).toEqual([`tracks:${world.snapshots.map(({ id }) => id).join(',')}`]);
    expect(world.discovery.getSimilarTracks).toHaveBeenCalledTimes(3);
    expect(world.discovery.getSimilarArtists).not.toHaveBeenCalled();
    expect(world.resolveTrack).toHaveBeenCalledTimes(12);
    for (const prefix of ['Alpha', 'Bravo', 'Delta']) {
      expect(countBy(playlist.tracks, prefix)).toBe(4);
    }
  });

  it('spends no request on seeds the song search has just returned', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: lane('Alpha', 8),
        [MAXWELL.title]: lane('Bravo', 8),
      },
    });
    await world.catalog.searchTracks(SADE.title);
    await world.catalog.searchTracks(MAXWELL.title);
    const spent = world.spotify.calls.length;

    const playlist = await world.run(8);

    expect(playlist.seeds.map((seed) => seed.id)).toEqual(
      world.snapshots.map((snapshot) => snapshot.id),
    );
    expect(world.spotify.calls.length - spent).toBe(
      world.resolveTrack.mock.calls.length,
    );
  });

  it('keeps every selected song when Spotify no longer returns one of them', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL, SEAL],
      answers: {
        [SADE.title]: lane('Alpha', 8),
        [MAXWELL.title]: lane('Bravo', 8),
        [SEAL.title]: lane('Delta', 8),
      },
    });
    world.spotify.on(({ path }) => path === '/tracks', {
      body: {
        tracks: world.snapshots.map((seed, index) => {
          const track = world.spotify.tracks().find(({ id }) => id === seed.id);
          return track && index !== 1 ? world.spotify.trackJson(track) : null;
        }),
      },
    });

    const playlist = await world.run(9);

    expect(playlist.seeds.map((seed) => seed.id)).toEqual(
      world.snapshots.map((snapshot) => snapshot.id),
    );
    for (const prefix of ['Alpha', 'Bravo', 'Delta']) {
      expect(countBy(playlist.tracks, prefix)).toBe(3);
    }
  });

  it('keeps every selected song when Spotify rejects the id of one', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: lane('Alpha', 8),
        [MAXWELL.title]: lane('Bravo', 8),
      },
    });
    const [first, second] = world.snapshots;
    world.spotify.on(({ path }) => path === '/tracks', { status: 400 });
    world.spotify.on(`tracks:${second.id}`, { status: 400 });

    const playlist = await world.run(8);

    expect(playlist.seeds.map((seed) => seed.id)).toEqual([
      first.id,
      second.id,
    ]);
    expect(
      world.spotify.requests.filter((label) => label.startsWith('tracks:')),
    ).toEqual([
      `tracks:${first.id},${second.id}`,
      `tracks:${first.id}`,
      `tracks:${second.id}`,
    ]);
  });

  it.each([
    ['a rate limit', 429, 'SPOTIFY_RATE_LIMITED'],
    ['an outage', 503, 'SPOTIFY_UNAVAILABLE'],
  ])(
    'stops on %s while reading the seeds, even with usable selections',
    async (_case, status, code) => {
      const world = setup({ seeds: [SADE, MAXWELL], answers: {} });
      world.spotify.on(({ path }) => path === '/tracks', { status });

      const failure = await world.run().catch((error: unknown) => error);

      expect([failure, (failure as Error).cause]).toContainEqual(
        expect.objectContaining({ code }),
      );
      expect(world.discovery.getSimilarTracks).not.toHaveBeenCalled();
    },
  );

  it('keeps disjoint seeds within one song when one starts with misses', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: lane('Alpha', 20),
        [MAXWELL.title]: [...lane('Ghost', 4), ...lane('Bravo', 20)],
      },
      missing: (candidate) => candidate.artistName.startsWith('Ghost'),
    });

    const playlist = await world.run(10);

    expect(playlist.tracks).toHaveLength(10);
    expect(countBy(playlist.tracks, 'Alpha')).toBe(5);
    expect(countBy(playlist.tracks, 'Bravo')).toBe(5);
  });

  it('leads with the songs several seeds list, once each', async () => {
    const shared = lane('Common', 3);
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: [...shared, ...lane('Alpha', 12)],
        [MAXWELL.title]: [...shared, ...lane('Bravo', 12)],
      },
    });

    const playlist = await world.run(9);

    expect(sent(world)[0]).toMatch(/^Common/);
    expect(countBy(playlist.tracks, 'Common')).toBe(3);
    expect(new Set(sent(world)).size).toBe(sent(world).length);
  });

  it('does not share a song one answer barely matches', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: [song('Weak', 'Faint', 0.005), ...lane('Alpha', 8)],
        [MAXWELL.title]: [song('Weak', 'Faint', 1), ...lane('Bravo', 8)],
      },
    });

    await world.run(6);

    expect(sent(world)[0]).not.toBe('Faint');
  });

  it('never sends or returns a seed song or its version by the same artist', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: [
          song(MAXWELL.artist, MAXWELL.title),
          song(MAXWELL.artist, `${MAXWELL.title} - Remastered`),
          song('Coverist', MAXWELL.title),
          ...lane('Alpha', 8),
        ],
        [MAXWELL.title]: [
          song(SADE.artist, `${SADE.title} (Live)`),
          ...lane('Bravo', 8),
        ],
      },
    });

    const playlist = await world.run(20);

    const bySeedArtists = world.resolveTrack.mock.calls.filter(
      ([artist]) => artist === SADE.artist || artist === MAXWELL.artist,
    );
    expect(bySeedArtists).toEqual([]);
    expect(playlist.tracks.map((track) => track.artistName)).toContain(
      'Coverist',
    );
  });

  it('sends one version of a song listed under two seeds', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: [song('Twin', 'Echo'), ...lane('Alpha', 8)],
        [MAXWELL.title]: [
          song('Twin', 'Echo - Remastered'),
          ...lane('Bravo', 8),
        ],
      },
    });

    await world.run(8);

    expect(
      sent(world).filter((title) => title.startsWith('Echo')),
    ).toHaveLength(1);
  });

  describe('attempt budget', () => {
    it('stops a seed at its share while the others still have candidates', async () => {
      const world = setup({
        seeds: [SADE, MAXWELL],
        answers: {
          [SADE.title]: lane('Alpha', 40),
          [MAXWELL.title]: lane('Ghost', 40),
        },
        missing: (candidate) => candidate.artistName.startsWith('Ghost'),
      });

      const playlist = await world.run(10);

      expect(playlist.tracks).toHaveLength(10);
      expect(sent(world).filter((t) => t.startsWith('Ghost'))).toHaveLength(10);
      expect(world.resolveTrack).toHaveBeenCalledTimes(20);
    });

    it('gives the unused share of an exhausted seed to the ones still running', async () => {
      const world = setup({
        seeds: [SADE, MAXWELL, SEAL],
        answers: {
          [SADE.title]: lane('Alpha', 20),
          // Eight misses: over an equal third of the margin, under a half.
          [MAXWELL.title]: [...lane('Ghost', 8), ...lane('Bravo', 5)],
          [SEAL.title]: lane('Delta', 1),
        },
        missing: (candidate) => candidate.artistName.startsWith('Ghost'),
      });

      const playlist = await world.run(10);

      expect(playlist.tracks).toHaveLength(10);
      expect(countBy(playlist.tracks, 'Delta')).toBe(1);
      expect(countBy(playlist.tracks, 'Bravo')).toBeGreaterThan(0);
    });

    it('reopens the queues when every one is out of budget, within the cap', async () => {
      const world = setup({
        seeds: [SADE, MAXWELL],
        answers: {
          [SADE.title]: [...lane('Ghost', 12), ...lane('Alpha', 8)],
          [MAXWELL.title]: [...lane('Phantom', 12), ...lane('Bravo', 8)],
        },
        missing: (candidate) => /^(Ghost|Phantom)/.test(candidate.artistName),
      });

      const playlist = await world.run(10);

      expect(world.resolveTrack).toHaveBeenCalledTimes(
        seedResolveAttemptLimit(10),
      );
      expect(countBy(playlist.tracks, 'Alpha')).toBe(3);
      expect(countBy(playlist.tracks, 'Bravo')).toBe(3);
    });
  });

  describe('seed artists', () => {
    it('allows one song per three related in total, taking turns', async () => {
      const own = (seed: Seed) =>
        titles(seed.artist, 5).map((title) => song(seed.artist, title));
      const world = setup({
        seeds: [SADE, MAXWELL],
        answers: {
          [SADE.title]: [...own(SADE), ...lane('Alpha', 5)],
          [MAXWELL.title]: [...own(MAXWELL), ...lane('Bravo', 4)],
        },
      });

      const playlist = await world.run(12);

      expect(playlist.tracks).toHaveLength(12);
      expect(countBy(playlist.tracks, SADE.artist)).toBe(2);
      expect(countBy(playlist.tracks, MAXWELL.artist)).toBe(1);
    });
  });

  describe('thin answers', () => {
    it('fills a thin seed from the similar artists of its own artist', async () => {
      const world = setup({
        seeds: [SADE, MAXWELL],
        answers: { [SADE.title]: lane('Alpha', 20), [MAXWELL.title]: [] },
        world: {
          similarArtists: ['Neighbor'],
          artistCharts: { Neighbor: titles('Neighbor', 8) },
        },
      });

      const playlist = await world.run(10);

      expect(world.discovery.getSimilarArtists).toHaveBeenCalledTimes(1);
      expect(world.discovery.getSimilarArtists).toHaveBeenCalledWith(
        MAXWELL.artist,
        12,
      );
      expect(countBy(playlist.tracks, 'Neighbor')).toBe(5);
    });

    it('splits the chart budget between the seed artists that need it', async () => {
      const neighbors = numbered('Neighbor', 20);
      const world = setup({
        seeds: [SADE, MAXWELL],
        answers: {},
        world: {
          artistCharts: Object.fromEntries(
            neighbors.map((name) => [name, titles(name, 1)]),
          ),
        },
      });
      world.discovery.getSimilarArtists.mockImplementation(((name: string) =>
        Promise.resolve(
          neighbors
            .slice(name === SADE.artist ? 0 : 10)
            .map((neighbor) => ({ name: neighbor, match: 1 })),
        )) as never);

      await world.run(10);

      const charted = world.discovery.getTopTracksForArtist.mock.calls
        .map(([artist]) => artist.name)
        .filter((name) => neighbors.includes(name));
      expect(charted).toEqual(
        [1, 11, 2, 12, 3, 13, 4, 14, 5, 15, 6, 16].map(
          (index) => neighbors[index - 1],
        ),
      );
    });

    it('keeps the other seeds when one fallback fails', async () => {
      const world = setup({
        seeds: [SADE, MAXWELL],
        answers: {},
        world: { artistCharts: { Neighbor: titles('Neighbor', 8) } },
      });
      world.discovery.getSimilarArtists.mockImplementation(((name: string) =>
        name === SADE.artist
          ? Promise.reject(new Error('Last.fm unavailable'))
          : Promise.resolve([{ name: 'Neighbor', match: 1 }])) as never);

      const playlist = await world.run(5);

      expect(countBy(playlist.tracks, 'Neighbor')).toBe(5);
    });
  });

  describe('failures', () => {
    it('fails the run when any similar-track request fails', async () => {
      const world = setup({ seeds: [SADE, MAXWELL], answers: {} });
      world.discovery.getSimilarTracks.mockImplementation(((
        _artist: string,
        title: string,
      ) =>
        title === MAXWELL.title
          ? Promise.reject(
              new DiscoveryProviderError({
                operation: 'track.getSimilar',
                httpStatus: 503,
                lastFmErrorCode: null,
                category: 'provider_server',
                retryable: true,
              }),
            )
          : Promise.resolve(lane('Alpha', 8))) as never);

      await expect(world.run()).rejects.toMatchObject({
        code: 'LASTFM_SIMILAR_FAILED',
      });
      expect(world.resolveTrack).not.toHaveBeenCalled();
    });

    it('stops every fallback when Last.fm rate limits one seed artist', async () => {
      const world = setup({ seeds: [SADE, MAXWELL], answers: {} });
      world.discovery.getSimilarArtists.mockRejectedValue(
        new DiscoveryProviderError({
          operation: 'artist.getSimilar',
          httpStatus: 429,
          lastFmErrorCode: 29,
          category: 'rate_limited',
          retryable: true,
        }),
      );

      await expect(world.run()).rejects.toMatchObject({
        code: 'DISCOVERY_RATE_LIMITED',
      });
      expect(world.discovery.getSimilarArtists).toHaveBeenCalledTimes(1);
      expect(world.discovery.getTopTracksForArtist).not.toHaveBeenCalled();
    });

    it('names the seed track Spotify no longer resolves', async () => {
      const world = setup({ seeds: [SADE, MAXWELL], answers: {} });
      world.snapshots[1] = {
        ...world.snapshots[1],
        id: 'goneSeed',
        uri: 'spotify:track:other',
      };

      await expect(world.run()).rejects.toMatchObject({
        code: 'TRACK_RESOLVE_FAILED',
        details: { id: 'goneSeed' },
      });
      expect(world.discovery.getSimilarTracks).not.toHaveBeenCalled();
    });
  });

  it('names, records and persists every seed', async () => {
    const world = setup({
      seeds: [SADE, MAXWELL],
      answers: {
        [SADE.title]: lane('Alpha', 8),
        [MAXWELL.title]: lane('Bravo', 8),
      },
    });

    const playlist = await world.run(6);

    expect(playlist.name).toBe(
      'Melofuse · Discover · Smooth Operator + Ascension',
    );
    expect(playlist.description).toBe(
      'Around “Smooth Operator” and “Ascension”. Made with Melofuse.',
    );
    expect(playlist.seeds.map((seed) => seed.id)).toEqual(
      world.snapshots.map((snapshot) => snapshot.id),
    );
    expect(playlist.tracks.map((track) => track.id.getValue())).not.toEqual(
      expect.arrayContaining(world.snapshots.map((snapshot) => snapshot.id)),
    );

    const durable = PlaylistGenerationSchema.parse(
      toDurableGeneration(playlist.generation),
    );
    expect(durable).toMatchObject({
      seed: { name: SADE.title },
      additionalSeeds: [{ name: MAXWELL.title, artistName: MAXWELL.artist }],
    });
    expect(JSON.stringify(durable)).not.toContain('albumImageUrl');

    expect(
      usageRecordFor({ generation: durable, seeds: [] }).seeds.map(
        (seed) => seed.name,
      ),
    ).toEqual([SADE.artist, MAXWELL.artist]);
  });

  it('counts an artist shared by two seeds once', async () => {
    const second: Seed = { artist: SADE.artist, title: 'Paradise' };
    const world = setup({
      seeds: [SADE, second],
      answers: {
        [SADE.title]: lane('Alpha', 8),
        [second.title]: lane('Bravo', 8),
      },
    });

    const playlist = await world.run(6);

    expect(usageRecordFor(playlist).seeds).toHaveLength(1);
  });
});

describe('Discover from one song', () => {
  it('resolves the weakest matches last', async () => {
    const tail = lane('Faint', 3).map((candidate) => ({
      ...candidate,
      match: 0.009,
      playcount: 9_000_000,
    }));
    const world = setup({
      seeds: [SADE],
      answers: { [SADE.title]: [...tail, ...lane('Alpha', 8)] },
    });

    await world.run(11);

    expect(
      sent(world)
        .slice(-3)
        .every((title) => title.startsWith('Faint')),
    ).toBe(true);
  });

  it('walks past any number of unmatched candidates', async () => {
    const world = setup({
      seeds: [SADE],
      answers: { [SADE.title]: [...lane('Ghost', 25), ...lane('Alpha', 5)] },
      missing: (candidate) => candidate.artistName.startsWith('Ghost'),
    });

    const playlist = await world.run(10);

    expect(playlist.tracks).toHaveLength(5);
  });
});
