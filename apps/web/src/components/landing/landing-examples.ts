type ExampleSong = Readonly<{ title: string; seed: number }>
type RelatedSong = ExampleSong & Readonly<{ artist: string }>

const RELATED_ARTISTS = ['Slowdive', 'Cocteau Twins', 'Galaxie 500'] as const

function related(title: string, seed: 0 | 1 | 2): RelatedSong {
  return { title, seed, artist: RELATED_ARTISTS[seed] }
}

export const MIX_EXAMPLE: Readonly<{
  artists: readonly string[]
  songs: readonly ExampleSong[]
}> = {
  artists: ['Led Zeppelin', 'Muddy Waters', 'Etta James'],
  songs: [
    { title: 'Stairway to Heaven', seed: 0 },
    { title: 'Mannish Boy', seed: 1 },
    { title: 'At Last', seed: 2 },
    { title: 'Whole Lotta Love', seed: 0 },
    { title: 'Got My Mojo Working', seed: 1 },
    { title: 'I’d Rather Go Blind', seed: 2 },
    { title: 'Black Dog', seed: 0 },
    { title: 'Hoochie Coochie Man', seed: 1 },
  ],
}

export const DISCOVER_EXAMPLE: Readonly<{
  picks: readonly Readonly<{ title: string; artist: string }>[]
  relatedArtists: readonly string[]
  songCount: number
  songs: readonly RelatedSong[]
}> = {
  picks: [
    { title: 'Space Song', artist: 'Beach House' },
    { title: 'Fade Into You', artist: 'Mazzy Star' },
  ],
  relatedArtists: RELATED_ARTISTS,
  songCount: 10,
  songs: [
    related('Alison', 0),
    related('Heaven or Las Vegas', 1),
    related('Tugboat', 2),
    related('When the Sun Hits', 0),
    related('Cherry-Coloured Funk', 1),
    related('Blue Thunder', 2),
  ],
}

export const AI_EXAMPLE: Readonly<{
  artists: readonly string[]
  songCount: number
  songs: readonly ExampleSong[]
}> = {
  artists: ['Nina Simone', 'Bill Withers'],
  songCount: 30,
  songs: [
    { title: 'Be My Husband', seed: 0 },
    { title: 'Hope She’ll Be Happier', seed: 1 },
    { title: 'Baltimore', seed: 0 },
  ],
}
