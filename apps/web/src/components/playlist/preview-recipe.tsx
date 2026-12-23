import {
  discoverArtistSeeds,
  discoverTrackSeeds,
  type PlaylistGeneration,
  type PlaylistSeedDto,
} from '@melofuse/contracts'
import { GenreIcon } from '@/components/genres/genre-icon'
import { useGenreLabel } from '@/components/genres/genre-labels'
import {
  ORDER_OPTIONS,
  POPULARITY_OPTIONS,
  selectionFilterLabels,
} from '@/components/playlist/generation-options'
import { recipeMaxArtistsItems } from '@/components/playlist/discover-max-artists'
import { artistLink } from '@/components/playlist/library-recipe-items'
import { LinkedSeedNames, RecipeSeeds } from '@/components/playlist/recipe-panel'
import {
  RecipeSummary,
  type RecipeSummaryItem,
} from '@/components/playlist/recipe-summary'
import { SeedSongList, type SeedSong } from '@/components/playlist/seed-song-list'
import type { StackSeed } from '@/components/playlist/seed-stack'
import { useT } from '@/i18n/use-t'
import type { MessageKey } from '@/i18n/messages'
import { formatSongCount } from '@/lib/song-count'
import { resolveSpotifyUrl } from '@/lib/spotify-links'

type Translate = ReturnType<typeof useT>

function optionLabel<T extends string>(
  options: readonly { value: T; labelKey: MessageKey }[],
  value: T,
  t: Translate,
): string {
  const match = options.find((option) => option.value === value)
  return match ? t(match.labelKey) : value
}

function stackSeeds(
  generation: PlaylistGeneration,
  genreLabel: ReturnType<typeof useGenreLabel>,
  playlistSeeds: readonly PlaylistSeedDto[],
): StackSeed[] {
  switch (generation.kind) {
    case 'artist_mix':
      return generation.seeds.map((seed) => ({
        id: seed.id,
        name: seed.name,
        imageUrl: seed.imageUrl,
      }))
    case 'genre_mix':
      return generation.seeds.map((seed) => ({
        id: seed.id,
        name: genreLabel(seed),
        icon: (
          <GenreIcon
            name={seed.name}
            id={seed.id}
            className="size-full bg-transparent"
            iconClassName="size-5"
          />
        ),
      }))
    case 'discover_artist':
      return discoverArtistStack(generation, playlistSeeds)
    case 'discover_track':
      return discoverTrackSeeds(generation).map((seed) => ({
        id: seed.id,
        name: seed.artistName ? `${seed.name} — ${seed.artistName}` : seed.name,
        imageUrl: seed.albumImageUrl,
        artwork: 'album',
      }))
  }
}

function seedSongs(
  generation: PlaylistGeneration,
  playlistSeeds: readonly PlaylistSeedDto[],
): SeedSong[] {
  if (generation.kind !== 'discover_track') {
    return []
  }
  const images = new Map(
    playlistSeeds
      .filter((seed) => seed.type === 'track')
      .map((seed) => [seed.id, seed.albumImageUrl]),
  )
  return discoverTrackSeeds(generation).map((seed) => ({
    id: seed.id,
    title: seed.name,
    credit: seed.artistName,
    imageUrl: images.get(seed.id) ?? seed.albumImageUrl,
    href: resolveSpotifyUrl('track', null, seed.id),
  }))
}

function discoverArtistStack(
  generation: Extract<PlaylistGeneration, { kind: 'discover_artist' }>,
  playlistSeeds: readonly PlaylistSeedDto[],
): StackSeed[] {
  const images = new Map(
    playlistSeeds
      .filter((seed) => seed.type === 'artist')
      .map((seed) => [seed.id, seed.imageUrl]),
  )
  return discoverArtistSeeds(generation).map((seed) => ({
    id: seed.id,
    name: seed.name,
    imageUrl:
      images.get(seed.id) ??
      (seed.id === generation.seed.id ? generation.seed.imageUrl : null),
  }))
}

function sizeItem(generation: PlaylistGeneration, t: Translate): RecipeSummaryItem {
  switch (generation.kind) {
    case 'artist_mix':
      return {
        label: t('library.recipePerArtist'),
        value: formatSongCount(generation.tracksPerSeed, t),
      }
    case 'genre_mix':
      return {
        label: t('library.recipePerGenre'),
        value: formatSongCount(generation.tracksPerSeed, t),
      }
    case 'discover_artist':
    case 'discover_track':
      return {
        label: t('discover.stepDetails'),
        value: formatSongCount(generation.targetTrackCount, t),
      }
  }
}

function exclusionValue(generation: PlaylistGeneration, t: Translate): string | null {
  const names = [
    ...generation.exclusions.artists,
    ...generation.exclusions.tracks.map((track) =>
      track.artist
        ? t('library.recipeTrackSeed', { title: track.title, artist: track.artist })
        : track.title,
    ),
  ]
  return names.length > 0 ? names.join(' · ') : null
}

export function PreviewRecipe({
  generation,
  playlistSeeds,
}: Readonly<{
  generation: PlaylistGeneration
  playlistSeeds: readonly PlaylistSeedDto[]
}>) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const seeds = stackSeeds(generation, genreLabel, playlistSeeds)
  const songs = seedSongs(generation, playlistSeeds)
  const names = seeds.map((seed) => seed.name).join(', ')
  const filters = selectionFilterLabels(generation.filters, t)
  const exclusions = exclusionValue(generation, t)
  const minutes = generation.targetDurationMinutes
  const items: RecipeSummaryItem[] = [
    {
      label: t('create.reach'),
      value: optionLabel(POPULARITY_OPTIONS, generation.popularity, t),
    },
    sizeItem(generation, t),
    ...recipeMaxArtistsItems(generation, t),
    {
      label: t('create.order'),
      value: optionLabel(ORDER_OPTIONS, generation.orderMode, t),
    },
    ...(filters.length > 0
      ? [{ label: t('recipe.filters'), value: filters.join(' · ') }]
      : []),
    ...(exclusions
      ? [{ label: t('library.recipeExclusions'), value: exclusions }]
      : []),
    ...(minutes !== null && minutes > 0
      ? [{ label: t('library.recipeDuration'), value: t('library.recipeMinutes', { count: minutes }) }]
      : []),
  ]
  const stackLabel =
    generation.kind === 'genre_mix'
      ? t('recipe.stackGenres', { names })
      : generation.kind === 'artist_mix'
        ? t('recipe.stackArtists', { names })
        : names

  return (
    <div className="space-y-3 border-t border-divider pt-4">
      <h3 className="type-heading text-ink">{t('recipe.title')}</h3>
      {songs.length > 1 ? (
        <SeedSongList songs={songs} />
      ) : (
        <RecipeSeeds
          seeds={seeds}
          names={names}
          namesContent={
            generation.kind === 'discover_artist' && seeds.length > 1 ? (
              <LinkedSeedNames
                seeds={seeds.map((seed) => ({
                  id: seed.id,
                  name: seed.name,
                  link: artistLink(seed, t),
                }))}
              />
            ) : undefined
          }
          stackLabel={stackLabel}
          emptyHint={t('recipe.emptySeed')}
          wrapNames={generation.kind === 'discover_artist'}
        />
      )}
      <RecipeSummary items={items} layout="flow" />
    </div>
  )
}
