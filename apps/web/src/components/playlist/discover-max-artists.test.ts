import { describe, expect, it } from 'vitest'
import {
  appliedMaxArtists,
  fitMaxArtists,
  selectableArtistRange,
} from '@/components/playlist/discover-max-artists'

describe('Discover artist limit bounds', () => {
  it.each([
    [1, null],
    [2, null],
    [3, { min: 2, max: 3 }],
    [50, { min: 2, max: 12 }],
  ])('offers a range for %i songs only when there is a choice', (songs, range) => {
    expect(selectableArtistRange(songs)).toEqual(range)
  })

  it.each([
    [null, 1, null],
    [null, 30, null],
    [5, 30, 5],
    [12, 12, 12],
    [5, 2, 5],
  ])('keeps a limit of %j for %i songs', (value, songs, fitted) => {
    expect(fitMaxArtists(value, songs)).toEqual({ value: fitted, clamp: null })
  })

  it.each([
    [12, 7, 7, 'songs'],
    [40, 7, 7, 'songs'],
    [13, 13, 12, 'control'],
    [40, 50, 12, 'control'],
  ] as const)('explains why %i artists do not fit %i songs', (value, songs, limit, cause) => {
    expect(fitMaxArtists(value, songs)).toEqual({
      value: limit,
      clamp: { limit, requested: value, cause },
    })
  })

  it.each([
    [null, 30, null],
    [5, 30, 5],
    [8, 4, 4],
    [5, 2, null],
    [5, 1, null],
  ])('applies a limit of %j to %i songs', (value, songs, applied) => {
    expect(appliedMaxArtists(value, songs)).toBe(applied)
  })
})
