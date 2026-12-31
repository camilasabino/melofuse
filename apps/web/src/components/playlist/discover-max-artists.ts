import {
  DEFAULT_DISCOVER_ARTISTS,
  discoverMaxArtistsBounds,
  MAX_TRACKS,
  MIN_DISCOVER_TRACKS,
  type PlaylistGeneration,
} from '@melofuse/contracts'
import type { RecipeSummaryItem } from '@/components/playlist/recipe-summary'
import type { MessageKey } from '@/i18n/messages'

type Translate = (
  key: MessageKey,
  vars?: Record<string, string | number>,
) => string

/* The song and artist faders share one track, so their positions compare. */
export const DISCOVER_SIZE_SCALE = { min: MIN_DISCOVER_TRACKS, max: MAX_TRACKS } as const
export const DISCOVER_SIZE_MARKS = [MIN_DISCOVER_TRACKS, 10, 20, 30, 40, MAX_TRACKS] as const

/* Closest two marks can sit, in songs, before their digits touch. */
const MARK_CLEARANCE = 3
const NARROW_MARK_CLEARANCE = 5

/* Both limits and the round counts of the song fader. A limit wins over a mark that crowds it. */
export function maxArtistsMarks({ min, max }: Readonly<{ min: number; max: number }>): {
  marks: number[]
  crowded: number[]
} {
  const roundCounts = DISCOVER_SIZE_MARKS.filter((mark) => mark > MIN_DISCOVER_TRACKS)
  const marks = [max]
  const crowded: number[] = []

  for (const mark of [min, ...roundCounts]) {
    const clearance = Math.min(...marks.map((kept) => Math.abs(kept - mark)))
    if (clearance >= MARK_CLEARANCE) {
      marks.push(mark)
      if (clearance < NARROW_MARK_CLEARANCE) {
        crowded.push(mark)
      }
    }
  }

  return { marks: marks.sort((a, b) => a - b), crowded }
}

export function selectableArtistRange(
  songs: number,
): { min: number; max: number } | null {
  const bounds = discoverMaxArtistsBounds(songs)
  return bounds && bounds.max > bounds.min ? bounds : null
}

export type MaxArtistsClamp = Readonly<{
  limit: number
  requested: number
}>

export function fitMaxArtists(
  value: number | null,
  songs: number,
): { value: number | null; clamp: MaxArtistsClamp | null } {
  const range = selectableArtistRange(songs)

  if (value === null || !range || value <= range.max) {
    return { value, clamp: null }
  }
  return { value: range.max, clamp: { limit: range.max, requested: value } }
}

export function appliedMaxArtists(value: number | null, songs: number): number | null {
  const range = selectableArtistRange(songs)
  return range && value !== null ? Math.min(value, range.max) : null
}

export function effectiveMaxArtists(value: number | null, songs: number): number {
  const range = selectableArtistRange(songs)
  return range ? Math.min(value ?? DEFAULT_DISCOVER_ARTISTS, range.max) : songs
}

export function maxArtistsValueText(count: number, t: Translate): string {
  return t(count === 1 ? 'discover.maxArtists.valueOne' : 'discover.maxArtists.value', { count })
}

export function recipeMaxArtistsItems(
  generation: PlaylistGeneration,
  t: Translate,
): RecipeSummaryItem[] {
  if (generation.kind !== 'discover_artist' || generation.maxArtists === undefined) {
    return []
  }
  return [
    {
      label: t('library.recipeMaxArtists'),
      value: t('discover.maxArtists.value', { count: generation.maxArtists }),
    },
  ]
}
