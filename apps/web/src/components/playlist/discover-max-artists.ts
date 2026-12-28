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
