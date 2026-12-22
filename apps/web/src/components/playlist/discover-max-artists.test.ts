import { describe, expect, it } from 'vitest'
import { fitMaxArtists, selectableArtistRange } from '@/components/playlist/discover-max-artists'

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
    [12, 7, 7, { kind: 'clamped', count: 7 }],
    [3, 2, null, { kind: 'unavailable' }],
  ])('fits a limit of %j into %i songs', (value, songs, fitted, notice) => {
    expect(fitMaxArtists(value, songs)).toEqual({ value: fitted, notice })
  })
})
