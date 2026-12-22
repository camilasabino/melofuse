import { z } from 'zod'
import {
  PopularityModeSchema,
  SelectionFiltersSchema,
  TrackOrderModeSchema,
  TrackSchema,
  type TrackDto,
} from '@melofuse/contracts'
import type { Artist } from '@/lib/api'
import type { DiscoverTrackSeed } from '@/lib/recipe-reuse'

export const DISCOVER_SEED_PARAM = 'seed'

const SPOTIFY_ID_MAX_LENGTH = 64
const ARTIST_IMAGE_URL_MAX_LENGTH = 500
const TRACK_URL_MAX_LENGTH = 2048
const CREDITED_ARTISTS_MAX = 50

const SeedIdSchema = z.string().min(1).max(SPOTIFY_ID_MAX_LENGTH)
const HttpsUrlSchema = z.string().startsWith('https://')
const ArtistImageUrlSchema = HttpsUrlSchema.max(ARTIST_IMAGE_URL_MAX_LENGTH)
const AlbumImageUrlSchema = HttpsUrlSchema.max(TRACK_URL_MAX_LENGTH)

const ResultSeedSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('artist'),
    artist: z.object({
      id: SeedIdSchema,
      name: TrackSchema.shape.artistName,
      imageUrl: ArtistImageUrlSchema.nullable(),
    }),
  }),
  z.object({
    kind: z.literal('track'),
    track: TrackSchema.pick({
      name: true,
      artistName: true,
      durationMs: true,
      popularity: true,
      explicit: true,
    }).extend({
      id: SeedIdSchema,
      artistId: SeedIdSchema,
      uri: z.string().min(1).max(TRACK_URL_MAX_LENGTH),
      albumImageUrl: AlbumImageUrlSchema.nullable(),
      artists: TrackSchema.shape.artists.unwrap().max(CREDITED_ARTISTS_MAX).optional(),
    }),
  }),
])

const SeedOriginSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('mix'), runId: z.number().int().positive() }),
  z.object({ kind: z.literal('ai') }),
])

const SeedCarrySchema = z.object({
  popularity: PopularityModeSchema.nullable(),
  orderMode: TrackOrderModeSchema.nullable(),
  filters: SelectionFiltersSchema,
})

const ArrivalSchema = z.object({
  seed: ResultSeedSchema,
  origin: SeedOriginSchema,
  carry: SeedCarrySchema,
})

export type DiscoverResultSeed =
  | { kind: 'artist'; artist: Artist }
  | { kind: 'track'; track: DiscoverTrackSeed }

export type DiscoverSeedOrigin = z.infer<typeof SeedOriginSchema>
export type DiscoverSeedCarry = z.infer<typeof SeedCarrySchema>
export type DiscoverSeedArrival = {
  seed: DiscoverResultSeed
  origin: DiscoverSeedOrigin
  carry: DiscoverSeedCarry
}

export type CreditedArtist = { id: string; name: string }

export type KnownArtistImage = { id: string; imageUrl?: string | null }

export function creditedResultArtists(track: TrackDto): CreditedArtist[] {
  const credits = track.artists?.length
    ? track.artists
    : [{ id: track.artistId, name: track.artistName }]
  const byId = new Map<string, CreditedArtist>()
  for (const { id, name } of credits) {
    if (id && !byId.has(id)) {
      byId.set(id, { id, name })
    }
  }

  return [...byId.values()].sort(
    (left, right) => Number(right.id === track.artistId) - Number(left.id === track.artistId),
  )
}

export function trackResultSeed(track: TrackDto): DiscoverResultSeed {
  return {
    kind: 'track',
    track: {
      id: track.id,
      name: track.name,
      artistId: track.artistId,
      artistName: track.artistName,
      uri: track.uri,
      albumImageUrl: usableImage(AlbumImageUrlSchema, track.albumImageUrl),
      durationMs: track.durationMs,
      popularity: track.popularity,
      explicit: track.explicit,
      artists: track.artists,
    },
  }
}

export function artistResultSeed(
  artist: CreditedArtist,
  known: readonly KnownArtistImage[],
): DiscoverResultSeed {
  const imageUrl =
    known
      .filter((candidate) => candidate.id === artist.id)
      .map((candidate) => usableImage(ArtistImageUrlSchema, candidate.imageUrl))
      .find((url) => url !== null) ?? null

  return { kind: 'artist', artist: { id: artist.id, name: artist.name, imageUrl } }
}

export function resultSeedId(seed: DiscoverResultSeed): string {
  return seed.kind === 'artist' ? seed.artist.id : seed.track.id
}

export function resultSeedName(seed: DiscoverResultSeed): string {
  return seed.kind === 'artist' ? seed.artist.name : seed.track.name
}

function seedParamValue(seed: DiscoverResultSeed): string {
  return `${seed.kind}:${resultSeedId(seed)}`
}

export function discoverSeedSearch(seed: DiscoverResultSeed): string {
  return `?${new URLSearchParams({ [DISCOVER_SEED_PARAM]: seedParamValue(seed) })}`
}

export function parseDiscoverSeedArrival(
  param: string | null,
  state: unknown,
): DiscoverSeedArrival | null {
  const parsed = ArrivalSchema.safeParse(state)
  if (!parsed.success || param !== seedParamValue(parsed.data.seed)) {
    return null
  }
  return parsed.data
}

export function readDiscoverSeedOrigin(state: unknown): DiscoverSeedOrigin | null {
  const parsed = z.object({ origin: SeedOriginSchema }).safeParse(state)
  return parsed.success ? parsed.data.origin : null
}

function usableImage(schema: z.ZodType<string>, url: string | null | undefined): string | null {
  const parsed = schema.safeParse(url)
  return parsed.success ? parsed.data : null
}
