import {
  SEEDS,
  anthemOf,
  applied,
  artistsOf,
  createJourney,
  intent,
  refinementOf,
  songSeeds,
  type Journey,
} from './ai-discover-journey.testing';

const THREE_SEEDS = SEEDS.slice(0, 3);
const WIDE = { neighborCount: 12 };
const SHALLOW_CATALOG = { chartSize: 3 };
const DEEP_CATALOG = { chartSize: 30 };

const distinctArtists = (tracks: readonly { artistName: string }[]) =>
  new Set(artistsOf(tracks)).size;

const limit = (value: number) => ({
  maxArtists: { operation: 'set' as const, value },
});

const requestOf = (journey: Journey) => journey.execute.mock.lastCall?.[0];

const recipeLimit = (recipe: object) =>
  'maxArtists' in recipe ? recipe.maxArtists : undefined;

async function startedWith(overrides: Parameters<typeof intent>[0]) {
  const journey = createJourney(intent(overrides), WIDE);
  return { journey, ...(await journey.start()) };
}

describe('Create with AI with a maximum number of artists', () => {
  describe('on the first playlist', () => {
    it('leaves the request, recipe and summary as before when none is stated', async () => {
      const { journey, response, recipe } = await startedWith({
        artists: ['Alpha'],
      });

      expect(requestOf(journey)).not.toHaveProperty('maxArtists');
      expect(recipe).not.toHaveProperty('maxArtists');
      expect(response.intent).not.toHaveProperty('maxArtists');
      expect(distinctArtists(response.playlist.tracks)).toBeGreaterThan(3);
    });

    it('limits the result artists, not the artists it starts from', async () => {
      const { journey, response, recipe } = await startedWith({
        artists: THREE_SEEDS,
        maxArtists: 2,
      });

      expect(requestOf(journey)).toMatchObject({ maxArtists: 2 });
      expect(response.playlist.seeds.map((seed) => seed.name)).toEqual(
        THREE_SEEDS,
      );
      expect(response.intent.artists).toEqual(THREE_SEEDS);
      expect(response.intent.maxArtists).toBe(2);
      expect(response.intent).not.toHaveProperty('requestedMaxArtists');
      expect(response.trackCount).toBe(10);
      expect(distinctArtists(response.playlist.tracks)).toBe(2);
      expect(artistsOf(response.playlist.tracks)).not.toEqual(
        expect.arrayContaining(['Alpha']),
      );
      expect(recipeLimit(recipe)).toBe(2);
    });

    it.each([
      [80, 30, 30],
      [12, 8, 8],
    ])(
      'applies %i artists to %i songs as %i and says what was asked',
      async (asked, songs, used) => {
        const { response, recipe } = await startedWith({
          artists: ['Alpha'],
          targetTrackCount: songs,
          maxArtists: asked,
        });

        expect(response.intent).toMatchObject({
          maxArtists: used,
          requestedMaxArtists: asked,
        });
        expect(recipeLimit(recipe)).toBe(used);
        expect(distinctArtists(response.playlist.tracks)).toBeLessThanOrEqual(
          used,
        );
      },
    );

    it('keeps a limit above the default when the songs allow it', async () => {
      const { journey, response, recipe } = await startedWith({
        artists: ['Alpha'],
        targetTrackCount: 30,
        maxArtists: 20,
      });

      expect(requestOf(journey)).toMatchObject({ maxArtists: 20 });
      expect(response.intent.maxArtists).toBe(20);
      expect(response.intent).not.toHaveProperty('requestedMaxArtists');
      expect(recipeLimit(recipe)).toBe(20);
    });

    it('asks for at least two artists before generating', async () => {
      const journey = createJourney(
        intent({ artists: ['Alpha'], maxArtists: 1 }),
        WIDE,
      );
      const { token, state } = await journey.interpret();

      expect(state.clarification).toMatchObject({
        reason: 'artist_limit_under_minimum',
        limit: 2,
        options: [{ type: 'set_max_artists', maxArtists: 2 }],
      });
      expect(journey.execute).not.toHaveBeenCalled();

      const answered = await journey.answer(token, {
        type: 'set_max_artists',
        maxArtists: 2,
      });
      const { response } = await journey.generate(token);

      expect(answered.intent?.maxArtists).toBe(2);
      expect(distinctArtists(response.playlist.tracks)).toBe(2);
    });

    it.each([
      ['a mix', { kind: 'artist_mix' as const, artists: ['Alpha'] }],
      [
        'a song Discover',
        {
          kind: 'discover_track' as const,
          seedTracks: songSeeds(['Alpha']),
        },
      ],
    ])('notes a limit on %s without applying it', async (_, overrides) => {
      const { journey, response, recipe } = await startedWith({
        ...overrides,
        maxArtists: 1,
      });

      expect(requestOf(journey)).not.toHaveProperty('maxArtists');
      expect(recipe).not.toHaveProperty('maxArtists');
      expect(response.intent.maxArtists).toBe(1);
    });
  });

  describe('when refining', () => {
    it('sets, raises and removes the limit, regenerating each time', async () => {
      const { journey, token } = await startedWith({ artists: ['Alpha'] });

      const set = await applied(journey, token, refinementOf(limit(3)));
      const raised = await applied(journey, token, refinementOf(limit(5)));
      const cleared = await applied(
        journey,
        token,
        refinementOf({ maxArtists: { operation: 'clear' } }),
      );

      expect(set.diff).toEqual([{ field: 'maxArtists', from: null, to: 3 }]);
      expect(distinctArtists(set.response.playlist.tracks)).toBe(3);
      expect(raised.diff).toEqual([{ field: 'maxArtists', from: 3, to: 5 }]);
      expect(distinctArtists(raised.response.playlist.tracks)).toBe(5);
      expect(cleared.diff).toEqual([
        { field: 'maxArtists', from: 5, to: null },
      ]);
      expect(cleared.response.intent).not.toHaveProperty('maxArtists');
      expect(requestOf(journey)).not.toHaveProperty('maxArtists');
      expect(distinctArtists(cleared.response.playlist.tracks)).toBeGreaterThan(
        5,
      );
    });

    it('keeps the limit while another artist is added as a starting point', async () => {
      const { journey, token } = await startedWith({
        artists: ['Alpha'],
        maxArtists: 3,
      });

      const { response } = await applied(
        journey,
        token,
        refinementOf({ artists: { add: ['Bravo'], remove: [] } }),
      );

      expect(response.intent.artists).toEqual(['Alpha', 'Bravo']);
      expect(response.intent.maxArtists).toBe(3);
      expect(requestOf(journey)).toMatchObject({
        maxArtists: 3,
        additionalArtistIds: [expect.any(String)],
      });
      expect(distinctArtists(response.playlist.tracks)).toBeLessThanOrEqual(3);
    });

    it.each([
      [
        'artist_limit_not_supported',
        { kind: 'artist_mix' as const, artists: ['Alpha'] },
        3,
      ],
      ['artist_limit_under_minimum', { artists: ['Alpha'] }, 1],
    ])(
      'leaves the playlist alone with %s',
      async (reason, overrides, asked) => {
        const { journey, token } = await startedWith(overrides);
        const generations = journey.execute.mock.calls.length;

        const { pending } = await journey.refine(
          token,
          refinementOf(limit(asked)),
        );

        expect(pending).toMatchObject({
          status: 'needs_clarification',
          clarification: { reason },
        });
        expect(journey.execute).toHaveBeenCalledTimes(generations);
      },
    );

    // With one seed and tied matches, the ranking returns neighbors 1, 11, 2, 12, 3…
    it.each([
      ['the first ones the ranking returns', 3, [1, 11]],
      ['partly the first ones the ranking returns', 3, [1, 2]],
      ['ranked further down', 3, [2, 3]],
      ['several of the first ones the ranking returns', 6, [1, 11, 2]],
      ['as many as half the limit', 8, [1, 11, 2, 12]],
      ['one artist with a single slot left', 2, [1]],
      ['already filling the limit', 2, [1, 11]],
      ['filling the limit from further down', 2, [2, 3]],
      ['filling a larger limit from further down', 3, [2, 3, 4]],
      ['filling the limit partly from further down', 2, [1, 3]],
    ])(
      'counts kept songs toward the limit when their artists are %s',
      async (_, value, neighborNumbers) => {
        const journey = createJourney(
          intent({ artists: ['Alpha'], targetTrackCount: 12 }),
          { ...WIDE, ...DEEP_CATALOG },
        );
        const { token, response } = await journey.start();
        const current = response.playlist.tracks;
        expect(distinctArtists(current)).toBe(12);
        const positions = neighborNumbers.map(
          (number) =>
            artistsOf(current).indexOf(`Alpha Neighbor ${number}`) + 1,
        );

        const refined = await applied(
          journey,
          token,
          refinementOf(limit(value)),
          positions,
        );
        const { tracks } = refined.response.playlist;

        for (const position of positions) {
          expect(tracks[position - 1]).toEqual(current[position - 1]);
        }
        expect(refined.response.trackCount).toBe(12);
        expect(distinctArtists(tracks)).toBe(value);
        expect(recipeLimit(refined.recipe)).toBe(value);
      },
    );

    it('keeps refining with the same artists once they are the only ones left', async () => {
      const journey = createJourney(
        intent({ artists: ['Alpha'], targetTrackCount: 12 }),
        { ...WIDE, ...DEEP_CATALOG },
      );
      const { token, response } = await journey.start();
      const positions = [2, 3].map(
        (number) =>
          artistsOf(response.playlist.tracks).indexOf(
            `Alpha Neighbor ${number}`,
          ) + 1,
      );
      const limited = await applied(
        journey,
        token,
        refinementOf(limit(2)),
        positions,
      );

      const grown = await applied(
        journey,
        token,
        refinementOf({ targetTrackCount: { operation: 'set', value: 20 } }),
      );

      expect(grown.response.trackCount).toBe(20);
      expect(new Set(artistsOf(grown.response.playlist.tracks))).toEqual(
        new Set(['Alpha Neighbor 2', 'Alpha Neighbor 3']),
      );
      expect(grown.response.playlist.tracks).toEqual(
        expect.arrayContaining(limited.response.playlist.tracks),
      );
      expect(recipeLimit(grown.recipe)).toBe(2);
    });

    it('stays within the limit when kept songs come from artists the new starting point does not reach', async () => {
      const { journey, token, response } = await startedWith({
        artists: ['Alpha'],
        maxArtists: 4,
      });
      const kept = response.playlist.tracks.slice(0, 2);

      const refined = await applied(
        journey,
        token,
        refinementOf(
          { artists: { add: ['Bravo'], remove: ['Alpha'] } },
          { firstTracks: 2 },
        ),
      );

      expect(refined.response.playlist.tracks.slice(0, 2)).toEqual(kept);
      expect(requestOf(journey)).toMatchObject({
        maxArtists: Math.max(2, 4 - distinctArtists(kept)),
      });
      expect(refined.response.trackCount).toBe(10);
      expect(distinctArtists(refined.response.playlist.tracks)).toBe(4);
      expect(recipeLimit(refined.recipe)).toBe(4);
    });

    it('asks again when the kept songs already have more artists than the limit', async () => {
      const { journey, token } = await startedWith({ artists: ['Alpha'] });

      const { pending } = await journey.refine(
        token,
        refinementOf(limit(2), { firstTracks: 4 }),
      );

      expect(pending).toMatchObject({
        status: 'needs_clarification',
        clarification: { reason: 'conflicting_changes' },
      });
    });

    it('refills after an exclusion from the artists it already uses', async () => {
      const journey = createJourney(
        intent({ artists: ['Alpha'], maxArtists: 5 }),
        { ...WIDE, ...SHALLOW_CATALOG },
      );
      const { token } = await journey.start();

      const { response, recipe } = await applied(
        journey,
        token,
        refinementOf({
          excludeArtists: { add: ['Alpha Neighbor 1'], remove: [] },
        }),
      );

      expect(artistsOf(response.playlist.tracks)).not.toContain(
        'Alpha Neighbor 1',
      );
      expect(response.trackCount).toBe(10);
      expect(distinctArtists(response.playlist.tracks)).toBeLessThanOrEqual(5);
      expect(recipeLimit(recipe)).toBe(5);
    });

    it('keeps the limit while the playlist grows', async () => {
      const { journey, token } = await startedWith({
        artists: ['Alpha'],
        maxArtists: 3,
      });

      const { response, recipe } = await applied(
        journey,
        token,
        refinementOf({
          targetTrackCount: { operation: 'set', value: 20 },
        }),
      );

      expect(response.trackCount).toBe(20);
      expect(distinctArtists(response.playlist.tracks)).toBe(3);
      expect(recipeLimit(recipe)).toBe(3);
      expect(response.playlist.tracks.map((track) => track.name)).not.toContain(
        anthemOf('Alpha'),
      );
    });
  });
});
