export const SEED_INKS = [
  'var(--color-seed-1)',
  'var(--color-seed-2)',
  'var(--color-seed-3)',
  'var(--color-seed-4)',
  'var(--color-seed-5)',
  'var(--color-seed-6)',
] as const

type EditorialTrack = Readonly<{ title: string; seed: 0 | 1 | 2 }>

export const EDITORIAL_MIX: Readonly<{
  seeds: readonly [string, string, string]
  tracks: readonly EditorialTrack[]
}> = {
  seeds: ['Led Zeppelin', 'Muddy Waters', 'Etta James'],
  tracks: [
    { title: 'Stairway to Heaven', seed: 0 },
    { title: 'Mannish Boy', seed: 1 },
    { title: 'At Last', seed: 2 },
    { title: 'Whole Lotta Love', seed: 0 },
    { title: 'Got My Mojo Working', seed: 1 },
    { title: 'I’d Rather Go Blind', seed: 2 },
  ],
}
