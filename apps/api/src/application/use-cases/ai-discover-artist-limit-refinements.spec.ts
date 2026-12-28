import type { AiSessionStateDto } from '@melofuse/contracts';
import {
  applied,
  artistsOf,
  createJourney,
  intent,
  refinementOf,
  songSeeds,
} from './ai-discover-journey.testing';

const WIDE = { neighborCount: 12, chartSize: 30 };
const LIMIT = 4;
const ORDER_CHANGES = ['orders by artist', 'orders by title'];

type Patch = Parameters<typeof refinementOf>[0];
type Preservation = NonNullable<Parameters<typeof refinementOf>[1]>;
type CurrentTrack = { name: string; artistName: string };

const fixed = (patch: Patch) => () => patch;

const REFINEMENTS: [string, (current: CurrentTrack[]) => Patch][] = [
  ['lowers the limit', fixed({ maxArtists: { operation: 'set', value: 3 } })],
  ['raises the limit', fixed({ maxArtists: { operation: 'set', value: 6 } })],
  ['adds a seed', fixed({ artists: { add: ['Delta'], remove: [] } })],
  ['swaps a seed', fixed({ artists: { add: ['Delta'], remove: ['Alpha'] } })],
  ['removes a seed', fixed({ artists: { add: [], remove: ['Bravo'] } })],
  ['grows', fixed({ targetTrackCount: { operation: 'set', value: 20 } })],
  ['shrinks', fixed({ targetTrackCount: { operation: 'set', value: 8 } })],
  [
    'targets a duration',
    fixed({ targetDurationMinutes: { operation: 'set', value: 30 } }),
  ],
  [
    'orders by artist',
    fixed({ orderMode: { operation: 'set', value: 'artist' } }),
  ],
  [
    'orders by title',
    fixed({ orderMode: { operation: 'set', value: 'title' } }),
  ],
  [
    'changes popularity',
    fixed({ popularity: { operation: 'set', value: 'rarities' } }),
  ],
  [
    'excludes an artist',
    (current) => ({
      excludeArtists: {
        add: [unkeptArtist(current)],
        remove: [],
      },
    }),
  ],
  [
    'excludes a song',
    (current) => ({
      excludeTracks: {
        add: [{ title: current[current.length - 1].name, artist: null }],
        remove: [],
      },
    }),
  ],
];

const PRESERVATIONS: [
  string,
  (current: CurrentTrack[]) => Preservation,
  number[],
][] = [
  ['nothing kept', () => ({}), []],
  ['the opening kept', () => ({ firstTracks: 2 }), []],
  ['selected songs kept', () => ({}), [1, 3]],
  [
    'an artist kept',
    (current) => ({ keptArtists: [current[0].artistName] }),
    [],
  ],
];

function unkeptArtist(current: readonly CurrentTrack[]): string {
  const kept = new Set(artistsOf(current.slice(0, 3)));
  const unkept = current.find((track) => !kept.has(track.artistName));

  return (unkept ?? current[current.length - 1]).artistName;
}

/** The generator shuffles, so a fixed sequence keeps every case replayable. */
beforeEach(() => {
  let state = 7;
  jest.spyOn(Math, 'random').mockImplementation(() => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  });
});

afterEach(() => jest.restoreAllMocks());

async function started(limit = LIMIT) {
  const journey = createJourney(
    intent({ artists: ['Alpha', 'Bravo'], maxArtists: limit }),
    WIDE,
  );
  return { journey, ...(await journey.start()) };
}

const artistCount = (tracks: readonly CurrentTrack[]) =>
  new Set(artistsOf(tracks)).size;

const namesOf = (tracks: readonly CurrentTrack[]) =>
  tracks.map((track) => track.name);

function namesIn(state: AiSessionStateDto): string[] {
  return state.execution?.status === 'generated'
    ? namesOf(state.execution.playlist.tracks)
    : [];
}

function positionsOfDistinctArtists(
  tracks: readonly CurrentTrack[],
  count: number,
): number[] {
  const firstPosition = new Map<string, number>();
  tracks.forEach((track, index) => {
    if (!firstPosition.has(track.artistName)) {
      firstPosition.set(track.artistName, index + 1);
    }
  });
  return [...firstPosition.values()].slice(0, count);
}

describe('the artist limit after a refinement', () => {
  describe.each(PRESERVATIONS)('with %s', (_, preservationFor, selected) => {
    it.each(REFINEMENTS)('holds when it %s', async (name, patchFor) => {
      const { journey, token, response } = await started();
      const current = response.playlist.tracks;
      const preservation = preservationFor(current);
      const keptPositions = [
        ...selected,
        ...(preservation.firstTracks ? [1, 2] : []),
        ...current.flatMap((track, index) =>
          preservation.keptArtists?.includes(track.artistName)
            ? [index + 1]
            : [],
        ),
      ];

      const { pending, state } = await journey.refine(
        token,
        refinementOf(patchFor(current), preservation),
        selected,
      );

      if (pending?.status === 'needs_clarification') {
        expect(ORDER_CHANGES).toContain(name);
        expect(pending.clarification.reason).toBe('conflicting_changes');
        expect(keptPositions.length).toBeGreaterThan(0);
        expect(namesIn(state)).toEqual(namesOf(current));
        return;
      }
      if (pending?.status !== 'proposed') {
        throw new Error(`Expected a candidate: ${JSON.stringify(pending)}`);
      }
      const { response: refined } = await journey.apply(token, pending.id);
      const { tracks } = refined.playlist;

      expect(artistCount(tracks)).toBeLessThanOrEqual(
        refined.intent.maxArtists ?? 0,
      );
      for (const position of keptPositions) {
        expect(tracks[position - 1]).toEqual(current[position - 1]);
      }
    });
  });

  it.each([
    [
      'a lower limit',
      { maxArtists: { operation: 'set' as const, value: 2 } },
      { keptArtists: 1, limit: 2, songs: 10, preset: 15 },
    ],
    [
      'a longer playlist',
      { targetTrackCount: { operation: 'set' as const, value: 20 } },
      { keptArtists: 3, limit: 4, songs: 20, preset: 30 },
    ],
  ])(
    'fills %s when the new starting point leaves one artist slot open',
    async (_, patch, { keptArtists, limit, songs, preset }) => {
      const { journey, token, response } = await started();
      const selected = positionsOfDistinctArtists(
        response.playlist.tracks,
        keptArtists,
      );

      const refined = await applied(
        journey,
        token,
        refinementOf({
          artists: { add: ['Delta'], remove: ['Alpha', 'Bravo'] },
          ...patch,
        }),
        selected,
      );

      expect(refined.response.trackCount).toBe(songs);
      expect(artistCount(refined.response.playlist.tracks)).toBe(limit);
      expect(refined.recipe).toMatchObject({
        maxArtists: limit,
        targetTrackCount: preset,
      });
    },
  );

  it('completes from the kept artists when they fill the limit and the seeds stay', async () => {
    const { journey, token, response } = await started();
    const current = response.playlist.tracks;
    const selected = positionsOfDistinctArtists(current, LIMIT);
    expect(selected).toHaveLength(LIMIT);

    const refined = await applied(
      journey,
      token,
      refinementOf({ targetTrackCount: { operation: 'set', value: 20 } }),
      selected,
    );
    const { tracks } = refined.response.playlist;

    for (const position of selected) {
      expect(tracks[position - 1]).toEqual(current[position - 1]);
    }
    expect(refined.response.trackCount).toBe(20);
    expect(new Set(artistsOf(tracks))).toEqual(
      new Set(selected.map((position) => current[position - 1].artistName)),
    );
    expect(refined.recipe).toMatchObject({ maxArtists: LIMIT });
  });

  it.each([
    ['swapped', { add: ['Delta'], remove: ['Alpha', 'Bravo'] }, ['Delta']],
    ['added', { add: ['Delta'], remove: [] }, ['Delta']],
    ['removed', { add: [], remove: ['Bravo'] }, ['Bravo']],
  ])(
    'asks to clarify when a seed is %s and the kept artists fill the limit',
    async (_, artists, names) => {
      const { journey, token, response } = await started();
      const selected = positionsOfDistinctArtists(
        response.playlist.tracks,
        LIMIT,
      );
      expect(selected).toHaveLength(LIMIT);
      const generations = journey.execute.mock.calls.length;

      const { pending, state } = await journey.refine(
        token,
        refinementOf({ artists }),
        selected,
      );

      expect(pending).toMatchObject({
        status: 'needs_clarification',
        clarification: { reason: 'conflicting_changes', names },
      });
      expect(journey.execute).toHaveBeenCalledTimes(generations);
      expect(namesIn(state)).toEqual(namesOf(response.playlist.tracks));
      expect(state.intent).toMatchObject({ artists: ['Alpha', 'Bravo'] });
    },
  );

  it('keeps the playlist when the artists filling the limit cannot complete it', async () => {
    const journey = createJourney(
      intent({ artists: ['Alpha', 'Bravo'], maxArtists: LIMIT }),
      { ...WIDE, chartSize: 3 },
    );
    const { token, response } = await journey.start();
    const selected = positionsOfDistinctArtists(
      response.playlist.tracks,
      LIMIT,
    );
    expect(selected).toHaveLength(LIMIT);

    const { pending, state } = await journey.refine(
      token,
      refinementOf({ targetTrackCount: { operation: 'set', value: 20 } }),
      selected,
    );

    expect(pending).toMatchObject({
      candidate: {
        status: 'failed',
        failure: { category: 'insufficient_results' },
      },
    });
    expect(namesIn(state)).toEqual(namesOf(response.playlist.tracks));
  });

  it('holds across successive refinements that keep songs', async () => {
    const { journey, token, response } = await started();
    let current = response.playlist.tracks;

    const chain = ['lowers the limit', 'adds a seed', 'grows', 'swaps a seed'];
    for (const [, patchFor] of REFINEMENTS.filter(([name]) =>
      chain.includes(name),
    )) {
      const refined = await applied(
        journey,
        token,
        refinementOf(patchFor(current), { firstTracks: 2 }),
      );
      current = refined.response.playlist.tracks;

      expect(artistCount(current)).toBeLessThanOrEqual(
        refined.response.intent.maxArtists ?? 0,
      );
    }
  });

  it('applies a limit stored on a mix once it becomes a Discover', async () => {
    const journey = createJourney(
      intent({ kind: 'artist_mix', artists: ['Alpha'], maxArtists: 3 }),
      WIDE,
    );
    const { token } = await journey.start();

    const { response } = await applied(
      journey,
      token,
      refinementOf(
        { kind: { operation: 'set', value: 'discover_artist' } },
        { firstTracks: 2 },
      ),
    );

    expect(artistCount(response.playlist.tracks)).toBeLessThanOrEqual(3);
  });
});

describe('removing an artist limit that is not used', () => {
  const clear = refinementOf({ maxArtists: { operation: 'clear' } });

  it.each([
    [
      'a mix',
      intent({ kind: 'artist_mix', artists: ['Alpha'], maxArtists: 5 }),
    ],
    [
      'a song Discover',
      intent({
        kind: 'discover_track',
        seedTracks: songSeeds(['Alpha']),
        maxArtists: 5,
      }),
    ],
  ])('drops it from %s without changing its songs', async (_, initial) => {
    const journey = createJourney(initial, WIDE);
    const { token, response } = await journey.start();
    const generations = journey.execute.mock.calls.length;

    const refined = await applied(journey, token, clear);

    expect(refined.diff).toEqual([{ field: 'maxArtists', from: 5, to: null }]);
    expect(refined.response.intent).not.toHaveProperty('maxArtists');
    expect(refined.response.playlist.tracks).toEqual(response.playlist.tracks);
    expect(journey.execute).toHaveBeenCalledTimes(generations);
  });

  it('still explains that a new value cannot be used on a mix', async () => {
    const journey = createJourney(
      intent({ kind: 'artist_mix', artists: ['Alpha'], maxArtists: 5 }),
      WIDE,
    );
    const { token } = await journey.start();

    const { pending } = await journey.refine(
      token,
      refinementOf({ maxArtists: { operation: 'set', value: 8 } }),
    );

    expect(pending).toMatchObject({
      clarification: { reason: 'artist_limit_not_supported' },
    });
  });

  it('says nothing changed when no limit was stated', async () => {
    const journey = createJourney(
      intent({ kind: 'artist_mix', artists: ['Alpha'] }),
      WIDE,
    );
    const { token } = await journey.start();

    const { pending } = await journey.refine(token, clear);

    expect(pending).toMatchObject({ status: 'unchanged' });
  });
});
