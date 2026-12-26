import { MAX_TRACKS } from '@/domain/constants';
import type { AiIntent } from './ai-intent';
import { normalizeAiIntent } from './ai-intent-rules';
import { recognizedCriteria } from './ai-recognized-criteria';

const NO_FILTERS: AiIntent['filters'] = {
  region: null,
  femaleVocals: false,
  releaseRange: null,
  excludeLive: false,
};

function seedless(overrides: Partial<AiIntent> = {}): AiIntent {
  return normalizeAiIntent({
    kind: 'genre_mix',
    artists: [],
    genres: [],
    seedTracks: [],
    filters: NO_FILTERS,
    targetTrackCount: null,
    targetDurationMinutes: null,
    mood: null,
    popularity: null,
    orderMode: null,
    excludeArtists: [],
    excludeTracks: [],
    unsupportedConstraints: [],
    ...overrides,
  });
}

function releaseRange(
  fromYear: number | null,
  toYear: number | null,
): AiIntent['filters'] {
  return { ...NO_FILTERS, releaseRange: { fromYear, toYear } };
}

describe('recognizedCriteria', () => {
  it('keeps a release period when only an activity comes with it', () => {
    const intent = seedless({
      filters: releaseRange(1980, 1989),
      unsupportedConstraints: [
        { category: 'activity', userText: 'para bailar' },
      ],
    });

    expect(recognizedCriteria(intent)).toEqual({
      releaseRange: { fromYear: 1980, toYear: 1989 },
    });
  });

  it('returns every valid criterion after the existing normalization', () => {
    const intent = seedless({
      filters: {
        region: 'argentinas',
        femaleVocals: true,
        releaseRange: { fromYear: 1990, toYear: null },
        excludeLive: true,
      },
      targetTrackCount: 20,
      targetDurationMinutes: 60,
      maxArtists: 5,
      popularity: 'rarities',
      orderMode: 'random',
      excludeArtists: ['Coldplay', 'coldplay'],
      excludeTracks: [{ title: 'Creep', artist: 'Radiohead' }],
    });

    expect(recognizedCriteria(intent)).toEqual({
      releaseRange: { fromYear: 1990 },
      region: 'argentina',
      femaleVocals: true,
      excludeLive: true,
      targetTrackCount: 20,
      targetDurationMinutes: 60,
      maxArtists: 5,
      popularity: 'rarities',
      orderMode: 'random',
      excludeArtists: ['Coldplay'],
      excludeTracks: [{ title: 'Creep', artist: 'Radiohead' }],
    });
  });

  it.each<[string, Partial<AiIntent>]>([
    ['reversed years', { filters: releaseRange(1995, 1990) }],
    ['an empty release range', { filters: releaseRange(null, null) }],
    ['an unknown region', { filters: { ...NO_FILTERS, region: 'Narnia' } }],
    ['a zero duration', { targetDurationMinutes: 0 }],
    ['too many songs', { targetTrackCount: MAX_TRACKS + 1 }],
    ['an artist limit below the minimum', { maxArtists: 1 }],
  ])('leaves out %s', (_label, overrides) => {
    expect(recognizedCriteria(seedless(overrides))).toBeNull();
  });

  it.each<[string, Partial<AiIntent>]>([
    ['an artist', { artists: ['Virus'] }],
    ['a genre', { genres: ['disco'] }],
    ['a song', { seedTracks: [{ title: 'Creep', artist: null }] }],
    ['a mood', { mood: 'happy' }],
  ])('reports nothing when there is %s to start from', (_label, overrides) => {
    const intent = seedless({
      filters: releaseRange(1980, 1989),
      ...overrides,
    });

    expect(recognizedCriteria(intent)).toBeNull();
  });
});
