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
import type { SeedLeading } from '@/components/playlist/ranking-group'
import { seedInk } from '@/components/playlist/song-ink'
import { EmptyState } from '@/components/ui/feedback'
import { TapeCounter } from '@/components/ui/tape-counter'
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
  value: number
}>) {
  return (
    <div className="stat-fact">
      <dt>{label}</dt>
      <dd>
        <TapeCounter value={value} places={2} />
        <span className="sr-only">{value}</span>
      </dd>
    </div>
  )
}

type LeadingSize = Parameters<SeedLeading>[2]

const LEADING_SIZES: Record<LeadingSize, string> = { row: 'size-11', tile: 'size-9' }

function ArtistAvatarFallback({ size }: Readonly<{ size: LeadingSize }>) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-art bg-selected-strong text-ink',
        LEADING_SIZES[size],
      )}
      aria-hidden
    >
      <Music2 className="size-4" strokeWidth={1.75} />
    </span>
  )
}

function ArtistAvatar({
  imageUrl,
  size,
}: Readonly<{ imageUrl: string | undefined; size: LeadingSize }>) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (!imageUrl || imageUrl === failedUrl) {
    return <ArtistAvatarFallback size={size} />
  }

  return (
    <SpotifyArtwork
      src={imageUrl}
      loading="lazy"
      className={cn('lg:rounded-art', LEADING_SIZES[size])}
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
        '-my-1 inline-block rounded-control py-1 underline-offset-4 transition-colors hover:text-link hover:underline',
        focusRing,
      )}
    >
      {name}
    </a>
  )
}

const genreRankLeading: SeedLeading = (item, position, size) => (
  <GenreIcon name={item.name} ink={seedInk(position)} className={LEADING_SIZES[size]} />
)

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
        illustrated
        title={t('stats.emptyTitle')}
        body={t('stats.emptyBody')}
        action={{ to: MIX_PATH, label: t('stats.emptyCta') }}
      />
    )
  }

  return (
    <div className="@container space-y-5 sm:space-y-6">
      <section aria-label={t('stats.overview')}>
        <dl className="stat-facts">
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

      <div className="ranking-pair">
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
            tiedLabel: (count) => t('stats.tiedArtists', { count }),
          }}
          empty={t('stats.topEmpty')}
          leading={(item, _position, size) => (
            <ArtistAvatar imageUrl={artistImages[item.seedKey]} size={size} />
          )}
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
            tiedLabel: (count) => t('stats.tiedGenres', { count }),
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
