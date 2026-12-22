import { useState } from 'react'
import { Music2 } from 'lucide-react'
import type { RankedSeedUsage, UserUsageStats } from '@/lib/api'
import { SpotifyArtwork } from '@/components/brand/spotify-artwork'
import { ProviderCredits } from '@/components/brand/provider-credits'
import { GenreIcon } from '@/components/genres/genre-icon'
import { useGenreLabel } from '@/components/genres/genre-labels'
import {
  RankingList,
  type RankingPagination,
} from '@/components/playlist/ranking-list'
import { EmptyState } from '@/components/ui/feedback'
import { useT } from '@/i18n/use-t'
import { MIX_PATH } from '@/lib/app-routes'
import { resolveSpotifyUrl } from '@/lib/spotify-links'
import { isUsageStatsEmpty } from '@/lib/usage-stats'
import { cn, focusRing } from '@/lib/utils'

function StatFact({
  label,
  value,
}: Readonly<{
  label: string
  value: number | string
}>) {
  return (
    <div className="flex min-w-0 items-baseline gap-2">
      <dd className="type-control font-semibold tabular-nums text-ink">
        {value}
      </dd>
      <dt className="type-caption text-ink-secondary">{label}</dt>
    </div>
  )
}

function ArtistAvatarFallback() {
  return (
    <span
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-selected-strong text-ink-secondary ring-1 ring-divider"
      aria-hidden
    >
      <Music2 className="size-4" strokeWidth={1.75} />
    </span>
  )
}

function ArtistAvatar({
  imageUrl,
}: Readonly<{ imageUrl: string | undefined }>) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (!imageUrl || imageUrl === failedUrl) {
    return <ArtistAvatarFallback />
  }

  return (
    <SpotifyArtwork
      src={imageUrl}
      shape="circle"
      loading="lazy"
      className="size-10"
      onError={() => setFailedUrl(imageUrl)}
    />
  )
}

function ArtistName({
  name,
  href,
  label,
}: Readonly<{ name: string; href: string | null; label: string }>) {
  if (!href) {
    return name
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={cn(
        'rounded-control underline-offset-4 transition-colors hover:text-link hover:underline',
        focusRing,
      )}
    >
      {name}
    </a>
  )
}

function genreRankLeading(item: RankedSeedUsage) {
  return (
    <GenreIcon
      name={item.name}
      id={item.seedKey}
      className="size-10 bg-selected-strong text-ink ring-1 ring-divider"
      iconClassName="size-4"
    />
  )
}

export function UsageStatsView({
  stats,
  artistImages = {},
  artistUrls = {},
  artistRanking,
  genreRanking,
}: Readonly<{
  stats: UserUsageStats
  artistImages?: Readonly<Record<string, string>>
  artistUrls?: Readonly<Record<string, string>>
  artistRanking?: RankingPagination
  genreRanking?: RankingPagination
}>) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const artistHref = (item: RankedSeedUsage) =>
    resolveSpotifyUrl('artist', artistUrls[item.seedKey], item.seedKey)

  if (isUsageStatsEmpty(stats)) {
    return (
      <EmptyState
        title={t('stats.emptyTitle')}
        body={t('stats.emptyBody')}
        action={{ to: MIX_PATH, label: t('stats.emptyCta') }}
      />
    )
  }

  return (
    <div className="space-y-10">
      <section aria-label={t('stats.overview')}>
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          <StatFact
            label={t('stats.uniqueArtists')}
            value={stats.uniqueArtists}
          />
          <StatFact
            label={t('stats.uniqueGenres')}
            value={stats.uniqueGenres}
          />
          <StatFact
            label={t('stats.artistMixes')}
            value={stats.artistMixCount}
          />
          <StatFact label={t('stats.genreMixes')} value={stats.genreMixCount} />
        </dl>
      </section>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <RankingList
          title={t('stats.topArtists')}
          items={artistRanking?.items ?? stats.topArtists}
          pagination={artistRanking}
          copy={{
            showMoreLabel: t('stats.showMoreArtists'),
            retryLabel: t('stats.retryMoreArtists'),
            errorMessage: t('stats.moreArtistsError'),
            shownMessage: (shown, total) =>
              t('stats.artistsShown', { shown, total }),
          }}
          empty={t('stats.topEmpty')}
          leading={(item) => <ArtistAvatar imageUrl={artistImages[item.seedKey]} />}
          displayName={(item) => (
            <ArtistName
              name={item.name}
              href={artistHref(item)}
              label={t('spotify.openArtist', { name: item.name })}
            />
          )}
          footer={<ProviderCredits spotify />}
        />
        <RankingList
          title={t('stats.topGenres')}
          items={genreRanking?.items ?? stats.topGenres}
          pagination={genreRanking}
          copy={{
            showMoreLabel: t('stats.showMoreGenres'),
            retryLabel: t('stats.retryMoreGenres'),
            errorMessage: t('stats.moreGenresError'),
            shownMessage: (shown, total) =>
              t('stats.genresShown', { shown, total }),
          }}
          empty={t('stats.topEmpty')}
          leading={genreRankLeading}
          displayName={(item) =>
            genreLabel({ id: item.seedKey, name: item.name })
          }
        />
      </div>
    </div>
  )
}
