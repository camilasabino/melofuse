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
    [null, 1, null, null],
    [null, 30, null, null],
    [5, 30, 5, null],
    [12, 12, 12, null],
    [12, 7, 7, 7],
    [5, 2, 5, null],
  ])('fits a limit of %j into %i songs', (value, songs, fitted, clampedTo) => {
    expect(fitMaxArtists(value, songs)).toEqual({ value: fitted, clampedTo })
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
