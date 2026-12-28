import { discoverArtistSeeds, discoverTrackSeeds } from '@melofuse/contracts';
import {
  SEEDS,
  anthemOf,
  applied,
  artistsOf,
  bandOf,
  createJourney,
  intent,
  neighbors,
  refinementOf,
  songSeeds,
} from './ai-discover-journey.testing';

const representedSeeds = (artistNames: readonly string[]) =>
  SEEDS.filter((seed) =>
    artistNames.some((name) => name.startsWith(`${seed} `)),
  );

describe('Create with AI with several Discover seeds', () => {
  it('carries five artists from the interpretation to the playlist and statistics', async () => {
    const journey = createJourney(intent({ artists: SEEDS }));

    const { response, recipe } = await journey.start();
    const artists = artistsOf(response.playlist.tracks);

    expect(response.intent.artists).toEqual(SEEDS);
    expect(response.playlist.seeds.map((seed) => seed.name)).toEqual(SEEDS);
    expect(response.trackCount).toBe(10);
    expect(representedSeeds(artists)).toEqual(SEEDS);
    expect(artists.filter((name) => SEEDS.includes(name))).toEqual([]);
    expect(response.unmetConstraints).toEqual([]);
    expect(journey.usedSeedNames()).toEqual(SEEDS);
    expect(
      recipe.kind === 'discover_artist' &&
        discoverArtistSeeds(recipe).map((seed) => seed.name),
    ).toEqual(SEEDS);
  });

  it('carries five songs from the interpretation to the playlist and statistics', async () => {
    const journey = createJourney(
      intent({ kind: 'discover_track', seedTracks: songSeeds(SEEDS) }),
    );

    const { response, recipe } = await journey.start();
    const names = response.playlist.tracks.map((track) => track.name);

    expect([
      response.intent.seedTrack,
      ...(response.intent.additionalSeedTracks ?? []),
    ]).toEqual(songSeeds(SEEDS));
    expect(response.playlist.seeds.map((seed) => seed.name)).toEqual(
      SEEDS.map(anthemOf),
    );
    expect(response.trackCount).toBe(10);
    expect(representedSeeds(artistsOf(response.playlist.tracks))).toEqual(
      SEEDS,
    );
    expect(names.filter((name) => name.endsWith('Anthem'))).toEqual([]);
    expect(journey.usedSeedNames()).toEqual(SEEDS.map(bandOf));
    expect(
      recipe.kind === 'discover_track' &&
        discoverTrackSeeds(recipe).map((seed) => seed.name),
    ).toEqual(SEEDS.map(anthemOf));
  });

  it('asks Spotify once for each named song, also after a refinement adds one', async () => {
    const journey = createJourney(
      intent({
        kind: 'discover_track',
        seedTracks: songSeeds(['Alpha', 'Bravo']),
      }),
    );
    const seedRequests = () =>
      journey.catalog.spotify.requests.filter(
        (label) => label.startsWith('tracks:') || label.includes('Anthem'),
      );

    const { token } = await journey.start();

    expect(seedRequests()).toHaveLength(2);

    const { response } = await applied(
      journey,
      token,
      refinementOf({ seedTracks: { add: songSeeds(['Delta']), remove: [] } }),
    );

    expect(seedRequests()).toHaveLength(3);
    expect(response.playlist.seeds.map((seed) => seed.name)).toEqual(
      ['Alpha', 'Bravo', 'Delta'].map(anthemOf),
    );
  });

  it('keeps the requested length when a similar artist is excluded', async () => {
    const journey = createJourney(
      intent({
        artists: SEEDS,
        excludeArtists: ['Alpha Neighbor 1'],
      }),
    );

    const { response } = await journey.start();

    expect(artistsOf(response.playlist.tracks)).not.toContain(
      'Alpha Neighbor 1',
    );
    expect(response.trackCount).toBe(10);
    expect(response.unmetConstraints).toEqual([]);
  });

  it('fails the whole generation naming every song it could not find', async () => {
    const journey = createJourney(
      intent({
        kind: 'discover_track',
        seedTracks: [
          { title: 'Missing One', artist: 'Nobody' },
          ...songSeeds(['Alpha']),
          { title: 'Missing Two', artist: null },
        ],
      }),
    );

    await expect(journey.start()).rejects.toMatchObject({
      code: 'AI_SEED_NOT_FOUND',
      details: {
        seedType: 'track',
        names: ['Missing One — Nobody', 'Missing Two'],
      },
    });
    expect(journey.execute).not.toHaveBeenCalled();
    expect(journey.recordCreation).not.toHaveBeenCalled();
  });

  it('regenerates with every seed after one is added, then after one is removed', async () => {
    const journey = createJourney(intent({ artists: ['Alpha', 'Bravo'] }));
    const { token } = await journey.start();

    const added = await applied(
      journey,
      token,
      refinementOf({ artists: { add: ['Delta'], remove: [] } }),
    );
    const removed = await applied(
      journey,
      token,
      refinementOf({ artists: { add: [], remove: ['Alpha', 'Bravo'] } }),
    );

    expect(added.diff).toEqual([
      { field: 'artists', added: ['Delta'], removed: [] },
    ]);
    expect(added.response.intent.artists).toEqual(['Alpha', 'Bravo', 'Delta']);
    expect(representedSeeds(artistsOf(added.response.playlist.tracks))).toEqual(
      ['Alpha', 'Bravo', 'Delta'],
    );
    expect(journey.usedSeedNames(1)).toEqual(['Alpha', 'Bravo', 'Delta']);
    expect(removed.response.playlist.seeds.map((seed) => seed.name)).toEqual([
      'Delta',
    ]);
    expect(
      representedSeeds(artistsOf(removed.response.playlist.tracks)),
    ).toEqual(['Delta']);
    expect(journey.execute.mock.lastCall?.[0]).not.toHaveProperty(
      'additionalArtistIds',
    );
  });

  it('keeps the first songs while a second song seed is added', async () => {
    const journey = createJourney(
      intent({ kind: 'discover_track', seedTracks: songSeeds(['Alpha']) }),
    );
    const { token, response } = await journey.start();
    const firstTwo = response.playlist.tracks.slice(0, 2);

    const refined = await applied(
      journey,
      token,
      refinementOf(
        { seedTracks: { add: songSeeds(['Bravo']), remove: [] } },
        { firstTracks: 2 },
      ),
    );

    expect(refined.response.playlist.tracks.slice(0, 2)).toEqual(firstTwo);
    expect(refined.response.trackCount).toBe(10);
    expect(refined.response.intent.additionalSeedTracks).toEqual(
      songSeeds(['Bravo']),
    );
    expect(refined.response.playlist.seeds.map((seed) => seed.name)).toEqual([
      anthemOf('Alpha'),
      anthemOf('Bravo'),
    ]);
  });

  describe('when an artist already in the playlist becomes a seed', () => {
    const addBravo = { artists: { add: ['Bravo'], remove: [] } };

    async function playlistWithBravoSongs() {
      const journey = createJourney(intent({ artists: ['Alpha'] }));
      journey.catalog.discovery.getSimilarArtists.mockImplementation(((
        seed: string,
      ) =>
        Promise.resolve(
          (seed === 'Alpha'
            ? ['Bravo', ...neighbors(seed)]
            : neighbors(seed)
          ).map((name) => ({ name, match: 1 })),
        )) as never);
      const { token, response } = await journey.start();
      const tracks = response.playlist.tracks;
      const bravoPositions = tracks.flatMap((track, index) =>
        track.artistName === 'Bravo' ? [index + 1] : [],
      );
      expect(bravoPositions.length).toBeGreaterThan(0);
      return { journey, token, tracks, bravoPositions };
    }

    type Keep = (positions: number[]) => {
      kept: number[];
      selected?: number[];
      options?: Parameters<typeof refinementOf>[1];
    };

    it.each<[string, Keep]>([
      [
        'selected by hand',
        (positions) => ({ kept: positions, selected: positions }),
      ],
      [
        'inside the kept opening',
        (positions) => ({
          kept: positions.slice(0, 1),
          options: { firstTracks: positions[0] },
        }),
      ],
      [
        'of an artist asked to stay',
        (positions) => ({
          kept: positions,
          options: { keptArtists: ['Bravo'] },
        }),
      ],
    ])('keeps the songs %s', async (_label, keep) => {
      const { journey, token, tracks, bravoPositions } =
        await playlistWithBravoSongs();
      const { kept, selected, options } = keep(bravoPositions);

      const refined = await applied(
        journey,
        token,
        refinementOf(addBravo, options),
        selected,
      );
      const result = refined.response.playlist.tracks;

      expect(kept.map((position) => result[position - 1])).toEqual(
        kept.map((position) => tracks[position - 1]),
      );
      expect(artistsOf(result).filter((name) => name === 'Bravo')).toHaveLength(
        kept.length,
      );
      expect(refined.response.intent.artists).toEqual(['Alpha', 'Bravo']);
      expect(refined.response.trackCount).toBe(10);
    });

    it('leaves out the songs nobody asked to keep', async () => {
      const { journey, token } = await playlistWithBravoSongs();

      const refined = await applied(journey, token, refinementOf(addBravo));

      expect(artistsOf(refined.response.playlist.tracks)).not.toContain(
        'Bravo',
      );
    });
  });

  it("offers a mix, not a Discover seed, when an artist's songs are asked for", async () => {
    const journey = createJourney(
      intent({
        artists: ['Alpha', 'Bravo'],
        unsupportedConstraints: [
          { category: 'seed_inclusion', userText: 'include Bravo songs' },
        ],
      }),
    );

    const { token, state } = await journey.interpret();

    expect(state.status).toBe('needs_clarification');
    expect(state.clarification).toMatchObject({
      reason: 'seed_inclusion_not_supported',
      options: [{ type: 'set_kind', kind: 'artist_mix' }],
    });
    await expect(journey.generate(token)).rejects.toThrow();
    expect(journey.execute).not.toHaveBeenCalled();

    await journey.choose(token, 'artist_mix');
    const { response } = await journey.generate(token);

    expect(response.intent.kind).toBe('artist_mix');
    expect(response.intent.unmetConstraints).toEqual([]);
    expect(new Set(artistsOf(response.playlist.tracks))).toEqual(
      new Set(['Alpha', 'Bravo']),
    );
  });

  it('asks which to start from for a song next to an independently named artist', async () => {
    const journey = createJourney(
      intent({
        kind: 'discover_track',
        artists: ['Delta'],
        seedTracks: songSeeds(['Alpha']),
      }),
    );

    const { token, state } = await journey.interpret();

    expect(state.clarification?.reason).toBe('mixed_seed_types');
    expect(journey.execute).not.toHaveBeenCalled();

    await journey.choose(token, 'discover_track');
    const { response } = await journey.generate(token);

    expect(response.intent.artists).toEqual([]);
    expect(response.playlist.seeds.map((seed) => seed.name)).toEqual([
      anthemOf('Alpha'),
    ]);
    expect(journey.usedSeedNames()).toEqual([bandOf('Alpha')]);
  });

  it('refills a Discover with several seeds after an exclusion', async () => {
    const journey = createJourney(intent({ artists: ['Alpha', 'Bravo'] }));
    const { token, response } = await journey.start();
    const excluded = response.playlist.tracks[0].artistName;

    const refined = await applied(
      journey,
      token,
      refinementOf({ excludeArtists: { add: [excluded], remove: [] } }),
    );

    expect(artistsOf(refined.response.playlist.tracks)).not.toContain(excluded);
    expect(refined.response.trackCount).toBe(10);
    expect(refined.response.playlist.seeds.map((seed) => seed.name)).toEqual([
      'Alpha',
      'Bravo',
    ]);
  });

  it.each([
    [
      'a sixth seed',
      refinementOf({ artists: { add: ['Kilo'], remove: [] } }),
      { reason: 'too_many_seeds', limit: 5, seedType: 'artist' },
    ],
    [
      "an artist's own songs",
      refinementOf(
        {},
        {
          unsupported: [
            { category: 'seed_inclusion', userText: 'add songs by Alpha' },
          ],
        },
      ),
      { reason: 'seed_inclusion_not_supported' },
    ],
    [
      'removing every seed',
      refinementOf({ artists: { add: [], remove: SEEDS } }),
      { reason: 'ambiguous_request' },
    ],
    [
      'a song next to the artists',
      refinementOf({
        seedTracks: { add: songSeeds(['Alpha']), remove: [] },
      }),
      { reason: 'mixed_seed_types' },
    ],
  ])(
    'leaves the playlist untouched when a refinement asks for %s',
    async (_label, interpretation, clarification) => {
      const journey = createJourney(intent({ artists: SEEDS }));
      const { token, response } = await journey.start();
      journey.execute.mockClear();

      const { pending, state } = await journey.refine(token, interpretation);

      expect(pending).toMatchObject({
        status: 'needs_clarification',
        clarification,
      });
      expect(state.execution?.status).toBe('generated');
      expect(
        state.execution?.status === 'generated' &&
          state.execution.playlist.tracks.map((track) => track.id),
      ).toEqual(response.playlist.tracks.map((track) => track.id));
      expect(journey.execute).not.toHaveBeenCalled();
    },
  );
});
