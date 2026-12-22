import type { ReactNode } from 'react'
import {
  supportedSelectionFilters,
  type PlaylistKind,
  type PopularityMode,
  type SelectionFilters,
  type TrackOrderMode,
} from '@melofuse/contracts'
import { maxArtistsValueText } from '@/components/playlist/discover-max-artists'
import {
  ORDER_OPTIONS,
  POPULARITY_OPTIONS,
  selectionFilterLabels,
} from '@/components/playlist/generation-options'
import {
  LinkedSeedNames,
  RecipePanel,
  RecipeSeeds,
} from '@/components/playlist/recipe-panel'
import { SeedSongList } from '@/components/playlist/seed-song-list'
import { SeedArtwork, SeedTitle } from '@/components/playlist/seed-visuals'
import { useT } from '@/i18n/use-t'
import { artistSpotifyUrl } from '@/lib/spotify-links'

export type DiscoverRecipeSeed = Readonly<{
  id: string
  kind: 'artist' | 'track'
  name: string
  imageUrl?: string | null
  credit?: string
  explicit?: boolean
  href?: string | null
}>

export function DiscoverRecipePanel({
  seeds,
  kind,
  filters,
  popularity,
  orderMode,
  songs,
  maxArtists,
  budgetId,
  children,
}: Readonly<{
  seeds: readonly DiscoverRecipeSeed[]
  kind: PlaylistKind
  filters: SelectionFilters
  popularity: PopularityMode
  orderMode: TrackOrderMode
  songs: number
  maxArtists: number | null
  budgetId: string
  children: ReactNode
}>) {
  const t = useT()
  const filterLabels = selectionFilterLabels(
    supportedSelectionFilters(kind, filters),
    t,
  )
  const popularityOption = POPULARITY_OPTIONS.find(
    (option) => option.value === popularity,
  )
  const orderOption = ORDER_OPTIONS.find((option) => option.value === orderMode)

  let songsDetail: string | null = null
  if (seeds.length === 1) {
    songsDetail = t('discover.summarySeed', { seed: seeds[0].name })
  } else if (seeds.length > 1) {
    songsDetail =
      kind === 'discover_track'
        ? t('discover.summarySongs', { count: seeds.length })
        : t('discover.summaryArtists', { count: seeds.length })
  }

  return (
    <RecipePanel
      lead={<DiscoverRecipeLead seeds={seeds} />}
      items={[
        {
          label: t('create.reach'),
          value: popularityOption ? t(popularityOption.labelKey) : null,
        },
        {
          label: t('create.order'),
          value: orderOption ? t(orderOption.labelKey) : null,
        },
        ...(maxArtists === null
          ? []
          : [
              {
                label: t('library.recipeMaxArtists'),
                value: maxArtistsValueText(maxArtists, t),
              },
            ]),
        {
          label: t('recipe.filters'),
          value:
            filterLabels.length > 0
              ? filterLabels.join(' · ')
              : t('create.noFilters'),
        },
      ]}
      songs={songs}
      songsDetail={songsDetail}
      budgetId={budgetId}
      actionFirstWhenStacked
    >
      {children}
    </RecipePanel>
  )
}

function DiscoverRecipeLead({
  seeds,
}: Readonly<{ seeds: readonly DiscoverRecipeSeed[] }>) {
  const t = useT()

  if (seeds.length > 1 && seeds[0].kind === 'track') {
    return (
      <SeedSongList
        songs={seeds.map((seed) => ({
          id: seed.id,
          title: seed.name,
          credit: seed.credit,
          imageUrl: seed.imageUrl,
          explicit: seed.explicit,
          href: seed.href,
        }))}
      />
    )
  }

  if (seeds.length > 1) {
    const names = seeds.map((seed) => seed.name).join(', ')
    return (
      <RecipeSeeds
        wrapNames
        seeds={seeds}
        names={names}
        namesContent={
          <LinkedSeedNames
            seeds={seeds.map((seed) => ({
              id: seed.id,
              name: seed.name,
              link: seedLink(seed, t),
            }))}
          />
        }
        stackLabel={t('recipe.stackArtists', { names })}
        emptyHint={t('recipe.emptySeed')}
      />
    )
  }

  const seed = seeds[0]
  if (!seed) {
    return <p className="text-ink-muted">{t('recipe.emptySeed')}</p>
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <SeedArtwork
        imageUrl={seed.imageUrl}
        title={seed.name}
        rounded={seed.kind === 'artist'}
        className="size-12"
        initialClassName="text-lg"
      />
      <div className="min-w-0">
        <SeedTitle
          name={seed.name}
          explicit={seed.explicit}
          className="font-semibold text-ink"
        />
        {seed.credit ? (
          <p className="type-caption break-words text-ink-secondary">
            {seed.credit}
          </p>
        ) : null}
      </div>
    </div>
  )
}

function seedLink(seed: DiscoverRecipeSeed, t: ReturnType<typeof useT>) {
  const href = artistSpotifyUrl(seed)
  return href
    ? { href, label: t('spotify.openArtist', { name: seed.name }) }
    : undefined
}
