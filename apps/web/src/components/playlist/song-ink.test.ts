import type { PlaylistSeedDto, TrackDto } from '@melofuse/contracts'
import { songInkFor } from './song-ink'

const seeds: PlaylistSeedDto[] = ['one', 'two'].map((id) => ({
  type: 'artist',
  id,
  name: id,
}))

function song(artistId: string, credited: string[] = []): TrackDto {
  return {
    id: 'track',
    name: 'Song',
    artistId,
    artistName: artistId,
    artists: credited.map((id) => ({ id, name: id })),
    durationMs: 1,
    popularity: null,
    uri: 'spotify:track:track',
  }
}

describe('songInkFor', () => {
  it('gives each song the ink of the seed it credits', () => {
    const ink = songInkFor(seeds)

    expect(ink(song('one'))).toEqual({ '--song-ink': 'var(--color-seed-1)' })
    expect(ink(song('guest', ['guest', 'two']))).toEqual({
      '--song-ink': 'var(--color-seed-2)',
    })
  })

  it('leaves songs without a known seed plain', () => {
    expect(songInkFor(seeds)(song('other'))).toBeUndefined()
    expect(songInkFor([{ type: 'genre', id: 'jazz', name: 'Jazz' }])(song('jazz'))).toBeUndefined()
  })
})
