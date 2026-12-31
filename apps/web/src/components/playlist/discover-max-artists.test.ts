import { describe, expect, it } from 'vitest'
import {
  appliedMaxArtists,
  effectiveMaxArtists,
  fitMaxArtists,
  maxArtistsMarks,
  selectableArtistRange,
} from '@/components/playlist/discover-max-artists'

describe('Discover artist limit bounds', () => {
  it.each([
    [1, null],
    [2, null],
    [3, { min: 2, max: 3 }],
    [30, { min: 2, max: 30 }],
    [50, { min: 2, max: 50 }],
  ])('offers a range for %i songs only when there is a choice', (songs, range) => {
    expect(selectableArtistRange(songs)).toEqual(range)
  })

  it.each([
    [null, 1, null],
    [null, 30, null],
    [5, 30, 5],
    [12, 12, 12],
    [40, 50, 40],
    [5, 2, 5],
  ])('keeps a limit of %j for %i songs', (value, songs, fitted) => {
    expect(fitMaxArtists(value, songs)).toEqual({ value: fitted, clamp: null })
  })

  it.each([
    [12, 7, 7],
    [40, 7, 7],
    [40, 20, 20],
  ])('lowers a limit of %i to fit %i songs', (value, songs, limit) => {
    expect(fitMaxArtists(value, songs)).toEqual({
      value: limit,
      clamp: { limit, requested: value },
    })
  })

  it.each([
    [null, 50, 12],
    [null, 8, 8],
    [null, 1, 1],
    [40, 50, 40],
    [40, 30, 30],
  ])('shows %j as the limit for %i songs: %i', (value, songs, shown) => {
    expect(effectiveMaxArtists(value, songs)).toBe(shown)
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

  it.each([
    [1, 1, [1, 10, 20, 30, 40, 50], []],
    [2, 3, [3, 10, 20, 30, 40, 50], []],
    [2, 6, [2, 6, 10, 20, 30, 40, 50], [2, 10]],
    [2, 23, [2, 10, 20, 23, 30, 40, 50], [20]],
    [2, 30, [2, 10, 20, 30, 40, 50], []],
    [2, 48, [2, 10, 20, 30, 40, 48], []],
    [2, 50, [2, 10, 20, 30, 40, 50], []],
  ])('marks a range of %i to %i on the song track', (min, max, marks, crowded) => {
    const result = maxArtistsMarks({ min, max })

    expect(result.marks).toEqual(marks)
    expect(result.crowded.sort((a, b) => a - b)).toEqual(crowded)
  })
})
