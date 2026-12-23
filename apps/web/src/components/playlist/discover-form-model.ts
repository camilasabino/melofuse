import { z } from 'zod'
import {
  DiscoverMaxArtistsSchema,
  DiscoverTrackTargetSchema,
  type SelectionFilters,
} from '@melofuse/contracts'
import { appliedMaxArtists } from '@/components/playlist/discover-max-artists'
import type { DiscoverSeedMode } from '@/components/playlist/discover-seed-field'
import { GENERATION_ORDER_MODES } from '@/components/playlist/generation-form-shared'
import type { Locale } from '@/i18n/messages'
import type { useT } from '@/i18n/use-t'
import type { Artist, GenerateDiscoverRequest } from '@/lib/api'
import {
  buildDiscoverArtistDescription,
  buildDiscoverTracksDescription,
} from '@/lib/playlist-name'
import {
  DISCOVER_TRACK_COUNT,
  discoverTrackRequestSeed,
  recipeConstraintPayload,
  type DiscoverTrackSeed,
} from '@/lib/recipe-reuse'

export const discoverFormSchema = z.object({
  popularity: z.enum(['popular', 'balanced', 'rarities']),
  targetTrackCount: DiscoverTrackTargetSchema,
  orderMode: z.enum(GENERATION_ORDER_MODES),
  maxArtists: DiscoverMaxArtistsSchema.nullable(),
})

export type DiscoverFormValues = z.infer<typeof discoverFormSchema>

export const DISCOVER_DEFAULT_VALUES: DiscoverFormValues = {
  popularity: 'balanced',
  targetTrackCount: DISCOVER_TRACK_COUNT,
  orderMode: 'random',
  maxArtists: null,
}

export function discoverDisabledReason(
  seedMode: DiscoverSeedMode,
  hasArtist: boolean,
  hasTrack: boolean,
  t: ReturnType<typeof useT>,
): string | null {
  if (seedMode === 'artist' && !hasArtist) {
    return t('discover.needArtist')
  }
  if (seedMode === 'track' && !hasTrack) {
    return t('discover.needTrack')
  }
  return null
}

type DiscoverRequestInput = Readonly<{
  seedMode: DiscoverSeedMode
  artists: readonly Artist[]
  tracks: readonly DiscoverTrackSeed[]
  filters: SelectionFilters
  values: DiscoverFormValues
  constraints: ReturnType<typeof recipeConstraintPayload>
  locale: Locale
  t: ReturnType<typeof useT>
}>

export function buildDiscoverRequest({
  seedMode,
  artists,
  tracks,
  filters,
  values,
  constraints,
  locale,
  t,
}: DiscoverRequestInput): GenerateDiscoverRequest | null {
  const shared = {
    targetTrackCount: values.targetTrackCount,
    filters,
    popularity: values.popularity,
    orderMode: values.orderMode,
    ...constraints,
  }
  if (seedMode === 'track') {
    return trackRequest(tracks, shared, locale, t)
  }
  return artistRequest(
    artists,
    shared,
    appliedMaxArtists(values.maxArtists, values.targetTrackCount),
    locale,
    t,
  )
}

type SharedRequest = Pick<
  GenerateDiscoverRequest,
  'targetTrackCount' | 'filters' | 'popularity' | 'orderMode'
> &
  ReturnType<typeof recipeConstraintPayload>

function trackRequest(
  tracks: readonly DiscoverTrackSeed[],
  shared: SharedRequest,
  locale: Locale,
  t: ReturnType<typeof useT>,
): GenerateDiscoverRequest | null {
  const [primary, ...others] = tracks
  if (!primary) {
    return null
  }
  return {
    kind: 'discover_track',
    trackId: primary.id,
    track: discoverTrackRequestSeed(primary),
    ...(others.length > 0
      ? { additionalTracks: others.map(discoverTrackRequestSeed) }
      : {}),
    description:
      others.length > 0
        ? buildDiscoverTracksDescription(
            tracks.map((track) => track.name),
            locale,
            t,
          )
        : t('playlist.discoverDescription.track', {
            seed: primary.name,
            artist: primary.artistName,
          }),
    ...shared,
  }
}

function artistRequest(
  artists: readonly Artist[],
  shared: SharedRequest,
  maxArtists: number | null,
  locale: Locale,
  t: ReturnType<typeof useT>,
): GenerateDiscoverRequest | null {
  const [primary, ...others] = artists
  if (!primary) {
    return null
  }
  return {
    kind: 'discover_artist',
    artistId: primary.id,
    artist: {
      id: primary.id,
      name: primary.name,
      imageUrl: primary.imageUrl ?? null,
    },
    ...(others.length > 0
      ? { additionalArtistIds: others.map((artist) => artist.id) }
      : {}),
    description: buildDiscoverArtistDescription(
      artists.map((artist) => artist.name),
      locale,
      t,
    ),
    ...shared,
    ...(maxArtists === null ? {} : { maxArtists }),
  }
}
