import {
  discoverMaxArtistsBounds,
  type PlaylistGeneration,
} from '@melofuse/contracts'
import type { RecipeSummaryItem } from '@/components/playlist/recipe-summary'
import type { MessageKey } from '@/i18n/messages'

type Translate = (
  key: MessageKey,
  vars?: Record<string, string | number>,
) => string

export type MaxArtistsNotice =
  | Readonly<{ kind: 'clamped'; count: number }>
  | Readonly<{ kind: 'unavailable' }>

export function selectableArtistRange(
  songs: number,
): { min: number; max: number } | null {
  const bounds = discoverMaxArtistsBounds(songs)
  return bounds && bounds.max > bounds.min ? bounds : null
}

export function fitMaxArtists(
  value: number | null,
  songs: number,
): { value: number | null; notice: MaxArtistsNotice | null } {
  const range = selectableArtistRange(songs)

  if (value === null) {
    return { value, notice: null }
  }
  if (!range) {
    return { value: null, notice: { kind: 'unavailable' } }
  }
  if (value > range.max) {
    return { value: range.max, notice: { kind: 'clamped', count: range.max } }
  }
  return { value, notice: null }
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
