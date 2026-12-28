import { emptySelectionFilters } from '@melofuse/contracts';
import type { AiIntent } from '@/domain/ai/ai-intent';
import type { ResolvedAiSeeds } from '@/domain/ai/ai-resolved-seeds';
import { MAX_TRACKS } from '@/domain/constants';
import { moodGenreIds } from '@/domain/genre/mood-genres';
import { buildAiExecutionPlan } from './ai-execution-plan';

function intent(overrides: Partial<AiIntent>): AiIntent {
  return {
    kind: 'artist_mix',
    artists: [],
    genres: [],
    seedTracks: [],
    filters: {
      region: null,
      femaleVocals: false,
      releaseRange: null,
      excludeLive: false,
    },
    targetTrackCount: null,
    targetDurationMinutes: null,
    mood: null,
    popularity: null,
    orderMode: null,
    excludeArtists: [],
    excludeTracks: [],
    unsupportedConstraints: [],
    ...overrides,
  };
}

function seeds(overrides: Partial<ResolvedAiSeeds> = {}): ResolvedAiSeeds {
  return { artists: [], genres: [], tracks: [], ...overrides };
}

const TWO_ARTISTS = seeds({
  artists: [
    { id: 'radiohead-id', name: 'Radiohead', imageUrl: 'https://img/r' },
    { id: 'interpol-id', name: 'Interpol' },
  ],
});

const ROCK = { id: 'rock', name: 'Rock' };
const RADIOHEAD = { id: 'radiohead-id', name: 'Radiohead' };

describe('buildAiExecutionPlan', () => {
  it('maps an artist mix onto the existing request with resolved snapshots and default settings', () => {
    const plan = buildAiExecutionPlan(
      intent({ artists: ['Radiohead', 'Interpol'] }),
      TWO_ARTISTS,
    );

    expect(plan.request).toEqual({
      kind: 'artist_mix',
      name: '',
      description: '',
      artistIds: ['radiohead-id', 'interpol-id'],
      artists: [
        { id: 'radiohead-id', name: 'Radiohead', imageUrl: 'https://img/r' },
        { id: 'interpol-id', name: 'Interpol', imageUrl: null },
      ],
      filters: emptySelectionFilters(),
      tracksPerSeed: 10,
      popularity: 'balanced',
      orderMode: 'random',
    });
    expect(plan.targetTrackCount).toBeNull();
  });

  it('spreads an explicit count across seeds and keeps familiarity and ordering unchanged', () => {
    const plan = buildAiExecutionPlan(
      intent({
        artists: ['Radiohead', 'Interpol'],
        targetTrackCount: 25,
        popularity: 'rarities',
        orderMode: 'artist',
      }),
      TWO_ARTISTS,
    );

    expect(plan.request).toMatchObject({
      tracksPerSeed: 13,
      popularity: 'rarities',
      orderMode: 'artist',
    });
    expect(plan.targetTrackCount).toBe(25);
  });

  it('never asks a generator for more than the per-seed track budget', () => {
    const twelveArtists = seeds({
      artists: Array.from({ length: 12 }, (_, index) => ({
        id: `artist-${index}`,
        name: `Artist ${index}`,
      })),
    });

    const plan = buildAiExecutionPlan(
      intent({ targetTrackCount: MAX_TRACKS }),
      twelveArtists,
    );

    expect(plan.request).toMatchObject({ tracksPerSeed: 4 });
  });

  it('expands a mood-only request into the curated mood genres', () => {
    const plan = buildAiExecutionPlan(
      intent({ kind: 'genre_mix', mood: 'calm' }),
      seeds(),
    );

    expect(plan.request).toMatchObject({
      kind: 'genre_mix',
      genreIds: [...moodGenreIds('calm')],
      tracksPerSeed: 10,
    });
  });

  it('keeps explicit genres authoritative and does not add mood genres', () => {
    const plan = buildAiExecutionPlan(
      intent({ kind: 'genre_mix', genres: ['Pop'], mood: 'happy' }),
      seeds({ genres: [{ id: 'pop', name: 'Pop' }] }),
    );

    expect(plan.request).toMatchObject({
      genreIds: ['pop'],
      tracksPerSeed: 25,
    });
  });

  it('carries the resolved region into the existing genre mix request', () => {
    const plan = buildAiExecutionPlan(
      intent({ kind: 'genre_mix', genres: ['rock argentino'] }),
      seeds({ genres: [{ id: 'rock', name: 'Rock' }] }),
    );

    expect(plan.request).toMatchObject({
      kind: 'genre_mix',
      genreIds: ['rock'],
      filters: { region: 'argentina' },
    });
    expect(
      buildAiExecutionPlan(
        intent({ kind: 'genre_mix', genres: ['Pop'] }),
        seeds({ genres: [{ id: 'pop', name: 'Pop' }] }),
      ).request,
    ).toMatchObject({ filters: { region: null } });
  });

  it('carries the region filter into discover requests', () => {
    const radiohead = seeds({
      artists: [{ id: 'radiohead-id', name: 'Radiohead' }],
    });

    expect(
      buildAiExecutionPlan(
        intent({
          kind: 'discover_artist',
          artists: ['Radiohead'],
          filters: {
            region: 'argentina',
            femaleVocals: false,
            releaseRange: null,
            excludeLive: false,
          },
        }),
        radiohead,
      ).request,
    ).toMatchObject({
      kind: 'discover_artist',
      filters: { region: 'argentina' },
    });
  });

  it.each<[AiIntent['kind'], Partial<AiIntent>, Partial<ResolvedAiSeeds>]>([
    ['genre_mix', { genres: ['rock'] }, { genres: [ROCK] }],
    ['discover_artist', { artists: ['Radiohead'] }, { artists: [RADIOHEAD] }],
    ['artist_mix', { artists: ['Radiohead'] }, { artists: [RADIOHEAD] }],
  ])(
    'carries the canonical track-level filters into a %s request',
    (kind, intentSeeds, resolved) => {
      const request = buildAiExecutionPlan(
        intent({
          kind,
          ...intentSeeds,
          filters: {
            region: null,
            femaleVocals: false,
            releaseRange: { fromYear: 1990, toYear: null },
            excludeLive: true,
          },
        }),
        seeds(resolved),
      ).request;

      expect(request).toMatchObject({
        kind,
        filters: {
          region: null,
          femaleVocals: false,
          releaseRange: { fromYear: 1990 },
          excludeLive: true,
        },
      });
    },
  );

  it('carries female vocals into a genre mix like the manual form', () => {
    expect(
      buildAiExecutionPlan(
        intent({
          kind: 'genre_mix',
          artists: [],
          genres: ['rock'],
          filters: {
            region: 'argentina',
            femaleVocals: true,
            releaseRange: { fromYear: 1990, toYear: 1999 },
            excludeLive: true,
          },
        }),
        seeds({ genres: [{ id: 'rock', name: 'Rock' }] }),
      ).request,
    ).toMatchObject({
      kind: 'genre_mix',
      genreIds: ['rock'],
      filters: {
        region: 'argentina',
        femaleVocals: true,
        releaseRange: { fromYear: 1990, toYear: 1999 },
        excludeLive: true,
      },
    });
  });

  it('keeps an artist seed authoritative over the mood', () => {
    const plan = buildAiExecutionPlan(
      intent({ kind: 'discover_artist', artists: ['Radiohead'], mood: 'sad' }),
      seeds({ artists: [{ id: 'radiohead-id', name: 'Radiohead' }] }),
    );

    expect(plan.request).toMatchObject({
      kind: 'discover_artist',
      artistId: 'radiohead-id',
      artist: { id: 'radiohead-id', name: 'Radiohead', imageUrl: null },
      targetTrackCount: 30,
    });
  });

  it('maps a seed track and rounds the discovery pool up to a supported target', () => {
    const plan = buildAiExecutionPlan(
      intent({
        kind: 'discover_track',
        seedTracks: [{ title: 'Teardrop', artist: 'Massive Attack' }],
        filters: {
          region: null,
          femaleVocals: false,
          releaseRange: null,
          excludeLive: false,
        },
        targetTrackCount: 20,
      }),
      seeds({
        tracks: [
          {
            id: 'teardrop-id',
            name: 'Teardrop',
            artistId: 'massive-id',
            artistName: 'Massive Attack',
            uri: 'spotify:track:teardrop-id',
            durationMs: 330_000,
            popularity: 70,
          },
        ],
      }),
    );

    expect(plan.request).toMatchObject({
      kind: 'discover_track',
      trackId: 'teardrop-id',
      track: {
        id: 'teardrop-id',
        artistId: 'massive-id',
        artistName: 'Massive Attack',
        uri: 'spotify:track:teardrop-id',
        albumImageUrl: null,
      },
      targetTrackCount: 30,
    });
    expect(plan.targetTrackCount).toBe(20);
  });

  it('plans a bounded candidate pool for a duration-only request', () => {
    const plan = buildAiExecutionPlan(
      intent({
        kind: 'genre_mix',
        genres: ['Shoegaze'],
        targetDurationMinutes: 60,
      }),
      seeds({ genres: [{ id: 'shoegaze', name: 'Shoegaze' }] }),
    );

    expect(plan.request).toMatchObject({ tracksPerSeed: 30 });
    expect(plan.targetTrackCount).toBeNull();
    expect(plan.targetDurationMinutes).toBe(60);
  });

  it('caps a long duration at the existing track limit instead of looping', () => {
    const plan = buildAiExecutionPlan(
      intent({ kind: 'discover_artist', targetDurationMinutes: 10_000 }),
      seeds({ artists: [{ id: 'radiohead-id', name: 'Radiohead' }] }),
    );

    expect(plan.request).toMatchObject({ targetTrackCount: MAX_TRACKS });
  });

  it('carries the explicit count, not the duration pool, when both are requested', () => {
    const plan = buildAiExecutionPlan(
      intent({
        artists: ['Radiohead', 'Interpol'],
        targetTrackCount: 10,
        targetDurationMinutes: 120,
      }),
      TWO_ARTISTS,
    );

    expect(plan.request).toMatchObject({ tracksPerSeed: 5 });
    expect(plan.targetTrackCount).toBe(10);
    expect(plan.targetDurationMinutes).toBe(120);
  });

  it('carries unresolved exclusion names for deterministic matching', () => {
    const plan = buildAiExecutionPlan(
      intent({
        artists: ['Radiohead', 'Interpol'],
        excludeArtists: ['Coldplay'],
        excludeTracks: [{ title: 'Creep', artist: 'Radiohead' }],
      }),
      TWO_ARTISTS,
    );

    expect(plan.exclusions).toEqual({
      artists: ['Coldplay'],
      tracks: [{ title: 'Creep', artist: 'Radiohead' }],
    });
  });
});

describe('buildAiExecutionPlan with several Discover seeds', () => {
  const artists = seeds({
    artists: [
      { id: 'radiohead-id', name: 'Radiohead' },
      { id: 'muse-id', name: 'Muse' },
      { id: 'blur-id', name: 'Blur' },
    ],
  });
  const songs = seeds({
    tracks: ['creep', 'yellow'].map((id) => ({
      id,
      name: id,
      artistId: `${id}-artist`,
      artistName: `${id} artist`,
      uri: `spotify:track:${id}`,
      durationMs: 200_000,
      popularity: 50,
    })),
  });

  it('sends every artist seed in the order it was named', () => {
    const plan = buildAiExecutionPlan(
      intent({ kind: 'discover_artist' }),
      artists,
    );

    expect(plan.request).toMatchObject({
      artistId: 'radiohead-id',
      additionalArtistIds: ['muse-id', 'blur-id'],
      targetTrackCount: 30,
    });
  });

  it('sends every song seed', () => {
    const plan = buildAiExecutionPlan(
      intent({ kind: 'discover_track' }),
      songs,
    );

    expect(plan.request).toMatchObject({
      trackId: 'creep',
      additionalTracks: [{ id: 'yellow', artistName: 'yellow artist' }],
    });
  });

  it.each([
    ['discover_artist', artists],
    ['discover_track', songs],
  ] as const)(
    'asks %s for the exact count instead of trimming a preset',
    (kind, resolved) => {
      const plan = buildAiExecutionPlan(
        intent({ kind, targetTrackCount: 10 }),
        resolved,
      );

      expect(plan.request).toMatchObject({ targetTrackCount: 10 });
    },
  );

  it('keeps the preset for a duration and for a smaller refinement fill', () => {
    const timed = buildAiExecutionPlan(
      intent({ kind: 'discover_artist', targetDurationMinutes: 30 }),
      artists,
    );
    const fill = buildAiExecutionPlan(
      intent({ kind: 'discover_artist', targetTrackCount: 20 }),
      artists,
      4,
    );

    expect(timed.request).toMatchObject({ targetTrackCount: 15 });
    expect(fill.request).toMatchObject({ targetTrackCount: 15 });
  });
});

describe('buildAiExecutionPlan with a maximum number of artists', () => {
  const artist = seeds({
    artists: [{ id: 'radiohead-id', name: 'Radiohead' }],
  });
  const requestOf = (overrides: Partial<AiIntent>, candidates?: number) =>
    buildAiExecutionPlan(
      intent({ kind: 'discover_artist', ...overrides }),
      artist,
      candidates,
    ).request;

  it.each([
    [{ maxArtists: 5 }, 5],
    [{ maxArtists: 20 }, 20],
    [{ maxArtists: 80, targetTrackCount: 50 }, 50],
    [{ maxArtists: 12, targetTrackCount: 8 }, 8],
    [{ maxArtists: 5, targetDurationMinutes: 60 }, 5],
  ])('sends %o to Discover as %i', (overrides, expected) => {
    expect(requestOf(overrides)).toMatchObject({ maxArtists: expected });
  });

  it('adds nothing to the request when no limit is stated', () => {
    expect(requestOf({})).not.toHaveProperty('maxArtists');
  });

  it('bounds the limit by the list actually requested for a small refill', () => {
    expect(
      requestOf({ maxArtists: 12, targetTrackCount: 30 }, 2),
    ).toMatchObject({ targetTrackCount: 15, maxArtists: 12 });
  });

  it('omits the limit when a single song leaves nothing to limit', () => {
    expect(
      requestOf({ maxArtists: 5, targetTrackCount: 1 }),
    ).not.toHaveProperty('maxArtists');
  });

  it('never limits a mix', () => {
    const plan = buildAiExecutionPlan(intent({ maxArtists: 2 }), TWO_ARTISTS);

    expect(plan.request).not.toHaveProperty('maxArtists');
  });
});
