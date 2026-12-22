import { emptySelectionFilters } from '@melofuse/contracts'
import { jazzTrack } from '@/test/playlist-fixtures'
import {
  artistResultSeed,
  creditedResultArtists,
  discoverSeedSearch,
  parseDiscoverSeedArrival,
  trackResultSeed,
} from './discover-seed-handoff'

const carry = { popularity: null, orderMode: null, filters: emptySelectionFilters() }
const origin = { kind: 'ai' as const }
const trackSeed = trackResultSeed({
  ...jazzTrack,
  albumImageUrl: 'http://insecure.example/cover',
})

describe('creditedResultArtists', () => {
  it('lists each artist with an id once, primary first', () => {
    expect(
      creditedResultArtists({
        ...jazzTrack,
        artists: [
          { id: 'artist-2', name: 'John Coltrane' },
          { name: 'Uncredited' },
          { id: 'artist-1', name: 'Miles Davis' },
          { id: 'artist-2', name: 'John Coltrane' },
        ],
      }),
    ).toEqual([
      { id: 'artist-1', name: 'Miles Davis' },
      { id: 'artist-2', name: 'John Coltrane' },
    ])
  })

  it('falls back to the primary artist without a credit list', () => {
    expect(creditedResultArtists({ ...jazzTrack, artists: undefined })).toEqual([
      { id: 'artist-1', name: 'Miles Davis' },
    ])
  })
})

describe('result seeds', () => {
  it('uses an artist image only when it belongs to that artist and is https', () => {
    const artist = { id: 'artist-1', name: 'Miles Davis' }

    expect(
      artistResultSeed(artist, [
        { id: 'artist-2', imageUrl: 'https://i.scdn.co/image/other' },
        { id: 'artist-1', imageUrl: 'http://insecure.example/miles' },
      ]),
    ).toMatchObject({ artist: { imageUrl: null } })
    expect(
      artistResultSeed(artist, [
        { id: 'artist-1', imageUrl: null },
        { id: 'artist-1', imageUrl: 'https://i.scdn.co/image/miles' },
      ]),
    ).toMatchObject({ artist: { imageUrl: 'https://i.scdn.co/image/miles' } })
  })

  it('drops a track image that is not https', () => {
    expect(trackSeed).toMatchObject({ track: { albumImageUrl: null } })
  })
})

describe('parseDiscoverSeedArrival', () => {
  const param = new URLSearchParams(discoverSeedSearch(trackSeed)).get('seed')
  const state = { seed: trackSeed, origin, carry }

  it('accepts state that matches the URL', () => {
    expect(param).toBe('track:track-1')
    expect(parseDiscoverSeedArrival(param, state)).toMatchObject(state)
  })

  it.each([
    ['there is no state', param, null],
    ['the id differs from the URL', 'track:track-2', state],
    ['the kind differs from the URL', 'artist:track-1', state],
    ['there is no param', null, state],
    [
      'an image is not https',
      'artist:artist-1',
      {
        ...state,
        seed: {
          kind: 'artist',
          artist: { id: 'artist-1', name: 'Miles', imageUrl: 'javascript:alert(1)' },
        },
      },
    ],
    [
      'a name is unbounded',
      'artist:artist-1',
      {
        ...state,
        seed: {
          kind: 'artist',
          artist: { id: 'artist-1', name: 'x'.repeat(201), imageUrl: null },
        },
      },
    ],
  ])('rejects the arrival when %s', (_label, seedParam, value) => {
    expect(parseDiscoverSeedArrival(seedParam, value)).toBeNull()
  })
})
