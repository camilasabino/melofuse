import type { CSSProperties } from 'react'
import type { PlaylistSeedDto, TrackDto } from '@melofuse/contracts'

const SEED_INKS = [
  'var(--color-seed-1)',
  'var(--color-seed-2)',
  'var(--color-seed-3)',
  'var(--color-seed-4)',
  'var(--color-seed-5)',
  'var(--color-seed-6)',
] as const

export function seedInk(position: number): string {
  return SEED_INKS[position % SEED_INKS.length]
}

export type SongInk = (track: TrackDto) => CSSProperties | undefined

export const PLAIN_INK: SongInk = () => undefined

// Only artist seeds can be told from a song. The artist is written in the row, so the ink never says it alone.
export function songInkFor(seeds: readonly PlaylistSeedDto[]): SongInk {
  const order = new Map<string, number>()
  for (const seed of seeds) {
    if (seed.type === 'artist' && !order.has(seed.id)) {
      order.set(seed.id, order.size)
    }
  }
  if (order.size === 0) {
    return PLAIN_INK
  }

  return (track) => {
    const credited = [track.artistId, ...(track.artists ?? []).map(({ id }) => id)]
    const id = credited.find((candidate) => candidate != null && order.has(candidate))
    if (id == null) {
      return undefined
    }
    return { '--song-ink': seedInk(order.get(id) ?? 0) } as CSSProperties
  }
}
