import {
  MAX_ARTISTS,
  MAX_GENRES,
  supportedSelectionFilters,
  type PopularityMode,
  type SelectionFilters,
} from '@melofuse/contracts'
import type { GENERATION_ORDER_MODES } from '@/components/playlist/generation-form-shared'
import type { useT } from '@/i18n/use-t'
import type { Artist, GenerateMixRequest, Genre } from '@/lib/api'
import {
  MIX_ARTIST_TRACKS_PER_SEED,
  MIX_GENRE_TRACKS_PER_SEED,
  type recipeConstraintPayload,
} from '@/lib/recipe-reuse'

export type MixSeedMode = 'artists' | 'genres'

export type MixFormValues = {
  tracksPerArtist: number
  tracksPerGenre: number
  popularity: PopularityMode
  orderMode: (typeof GENERATION_ORDER_MODES)[number]
}

export const MIX_DEFAULT_VALUES: MixFormValues = {
  tracksPerArtist: MIX_ARTIST_TRACKS_PER_SEED,
  tracksPerGenre: MIX_GENRE_TRACKS_PER_SEED,
  popularity: 'balanced',
  orderMode: 'random',
}

export function clampedTrackCount(
  current: number,
  max: number,
  fallback: number,
): number | null {
  if (Number.isFinite(current) && current >= 1 && current <= max) {
    return null
  }
  const base = Number.isFinite(current) ? current : fallback
  return Math.min(max, Math.max(1, Math.round(base)))
}

export function mixValidationError(
  mode: MixSeedMode,
  artistCount: number,
  genreCount: number,
  t: ReturnType<typeof useT>,
): string | null {
  if (mode === 'artists') {
    if (artistCount === 0) {
      return t('create.addArtist')
    }
    if (artistCount > MAX_ARTISTS) {
      return t('create.maxArtists', { max: MAX_ARTISTS })
    }
    return null
  }
  if (genreCount === 0) {
    return t('create.addGenre')
  }
  if (genreCount > MAX_GENRES) {
    return t('create.maxGenres', { max: MAX_GENRES })
  }
  return null
}

export function mixDisabledReason(
  mode: MixSeedMode,
  artistCount: number,
  genreCount: number,
  t: ReturnType<typeof useT>,
): string | null {
  if (mode === 'artists' && artistCount === 0) {
    return t('create.needArtist')
  }
  if (mode === 'genres' && genreCount === 0) {
    return t('create.needGenre')
  }
  return null
}

type MixRequestInput = Readonly<{
  mode: MixSeedMode
  artists: readonly Artist[]
  genres: readonly Genre[]
  filters: SelectionFilters
  values: MixFormValues
  name: string
  description: string
  constraints: ReturnType<typeof recipeConstraintPayload>
}>

export function buildMixRequest({
  mode,
  artists,
  genres,
  filters,
  values,
  name,
  description,
  constraints,
}: MixRequestInput): GenerateMixRequest {
  if (mode === 'genres') {
    return {
      kind: 'genre_mix',
      name,
      description,
      genreIds: genres.map((genre) => genre.id),
      filters: supportedSelectionFilters('genre_mix', filters),
      popularity: values.popularity,
      tracksPerSeed: values.tracksPerGenre,
      orderMode: values.orderMode,
      ...constraints,
    }
  }
  return {
    kind: 'artist_mix',
    name,
    description,
    artistIds: artists.map((artist) => artist.id),
    artists: artists.map((artist) => ({
      id: artist.id,
      name: artist.name,
      imageUrl: artist.imageUrl ?? null,
    })),
    filters: supportedSelectionFilters('artist_mix', filters),
    tracksPerSeed: values.tracksPerArtist,
    popularity: values.popularity,
    orderMode: values.orderMode,
    ...constraints,
  }
}
