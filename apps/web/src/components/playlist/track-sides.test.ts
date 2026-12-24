import type { TrackDto } from '@melofuse/contracts'
import { curatedTracks, type TrackCuration } from './track-curation'
import { firstOfSideB, trackSides } from './track-sides'

function generated(count: number): TrackDto[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `track-${index + 1}`,
    name: `Song ${index + 1}`,
    artistId: 'artist',
    artistName: 'Artist',
    durationMs: 180_000,
    popularity: 50,
    uri: `spotify:track:track-${index + 1}`,
  }))
}

function sidesOf(count: number, removedPositions: number[] = []) {
  const tracks = generated(count)
  const curation: TrackCuration = {
    removed: removedPositions.map((position) => ({
      position,
      trackId: `track-${position}`,
    })),
  }
  const kept = curatedTracks(tracks, curation)
  const sides = trackSides(
    kept.map(({ track }) => track),
    firstOfSideB(count, kept),
  )
  return sides?.map(({ firstNumber, tracks: songs }) => ({
    firstNumber,
    songs: songs.map(({ name }) => Number(name.replace('Song ', ''))),
  }))
}

describe('track sides', () => {
  it.each([
    [8, 4],
    [25, 13],
    [30, 15],
    [50, 25],
  ])('splits %i songs after the first %i and keeps counting', (count, sideA) => {
    const sides = sidesOf(count)

    expect(sides?.map(({ songs }) => songs.length)).toEqual([sideA, count - sideA])
    expect(sides?.[1].firstNumber).toBe(sideA + 1)
  })

  it('has no sides under eight songs', () => {
    expect(sidesOf(7)).toBeUndefined()
  })

  it('never moves a song to the other side when others are removed', () => {
    expect(sidesOf(10, [1, 2, 6])).toEqual([
      { firstNumber: 1, songs: [3, 4, 5] },
      { firstNumber: 4, songs: [7, 8, 9, 10] },
    ])
  })

  it.each([
    ['A', [1, 2, 3, 4]],
    ['B', [5, 6, 7, 8]],
  ])('has no sides once side %s is empty', (_, removed) => {
    expect(sidesOf(8, removed)).toBeUndefined()
  })
})
