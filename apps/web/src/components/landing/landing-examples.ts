type ExampleSong = Readonly<{ title: string; seed: number }>
type CreditedSong = ExampleSong & Readonly<{ artist: string }>

export const MIX_EXAMPLE: Readonly<{
  artists: readonly string[]
  songs: readonly ExampleSong[]
}> = {
  artists: ['Led Zeppelin', 'Muddy Waters', 'Etta James'],
  songs: [
    { title: 'Whole Lotta Love', seed: 0 },
    { title: 'At Last', seed: 2 },
    { title: 'Black Dog', seed: 0 },
    { title: 'Mannish Boy', seed: 1 },
    { title: 'I’d Rather Go Blind', seed: 2 },
    { title: 'Hoochie Coochie Man', seed: 1 },
    { title: 'Got My Mojo Working', seed: 1 },
    { title: 'Stairway to Heaven', seed: 0 },
  ],
}

export const DISCOVER_EXAMPLE: Readonly<{
  picks: readonly Readonly<{ title: string; artist: string }>[]
  songCount: number
  songs: readonly CreditedSong[]
}> = {
  picks: [
    { title: 'Space Song', artist: 'Beach House' },
    { title: 'Fade Into You', artist: 'Mazzy Star' },
  ],
  songCount: 10,
  songs: [
    { title: 'Alison', artist: 'Slowdive', seed: 0 },
    { title: 'Heaven or Las Vegas', artist: 'Cocteau Twins', seed: 1 },
    { title: 'Tugboat', artist: 'Galaxie 500', seed: 2 },
    { title: 'When the Sun Hits', artist: 'Slowdive', seed: 0 },
    { title: 'Cherry-Coloured Funk', artist: 'Cocteau Twins', seed: 1 },
    { title: 'Blue Thunder', artist: 'Galaxie 500', seed: 2 },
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
