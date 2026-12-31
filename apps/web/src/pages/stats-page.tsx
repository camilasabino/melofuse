import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RotateCcw } from 'lucide-react'
import { api } from '@/lib/api'
import { UsageStatsView } from '@/components/playlist/usage-stats'
import { ErrorState } from '@/components/ui/feedback'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useT } from '@/i18n/use-t'
import { useStatsArtistArtwork } from '@/hooks/use-stats-artist-artwork'
import { useUsageRanking } from '@/hooks/use-usage-ranking'
import { isUsageStatsEmpty, shownSeedKeys, USAGE_STATS_QUERY_KEY } from '@/lib/usage-stats'

const LOADING_ROWS = 7

function RankingLoading() {
  return (
    <div className="panel-face">
      {Array.from({ length: LOADING_ROWS }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  )
}

function StatsLoading({ label }: Readonly<{ label: string }>) {
  return (
    <div className="@container">
      <output className="sr-only">{label}</output>
      <div aria-hidden className="stats-loading space-y-5 sm:space-y-6">
        <div className="stat-facts">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="stat-fact" />
          ))}
        </div>
        <div className="ranking-pair">
          <RankingLoading />
          <RankingLoading />
        </div>
      </div>
    </div>
  )
}

export function StatsPage() {
  const t = useT()
  useDocumentTitle(t('nav.stats'))
  const queryClient = useQueryClient()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: USAGE_STATS_QUERY_KEY,
    queryFn: () => api.getUsageStats(),
    refetchOnMount: 'always',
  })

  const artistRanking = useUsageRanking(
    'artist',
    data?.topArtists ?? [],
    data?.uniqueArtists ?? 0,
  )
  const genreRanking = useUsageRanking(
    'genre',
    data?.topGenres ?? [],
    data?.uniqueGenres ?? 0,
  )
  const artwork = useStatsArtistArtwork(
    [{ offset: 0, items: data?.topArtists ?? [] }, ...artistRanking.pages],
    shownSeedKeys(artistRanking.items, artistRanking.revealed),
  )

  const resetMutation = useMutation({
    mutationFn: () => api.resetUsageStats(),
    onSuccess: async () => {
      setConfirmOpen(false)
      artistRanking.collapse()
      genreRanking.collapse()
      await queryClient.invalidateQueries({
        queryKey: USAGE_STATS_QUERY_KEY,
        exact: true,
      })
    },
  })

  const canReset = data != null && !isUsageStatsEmpty(data)

  return (
    <PageContainer>
      <PageHeader title={t('stats.title')} description={t('stats.subtitle')} />

      {isLoading && <StatsLoading label={t('stats.loading')} />}

      {isError && (
        <ErrorState
          message={t('stats.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !isError && data && (
        <UsageStatsView
          stats={data}
          artistImages={artwork.images}
          artistUrls={artwork.urls}
          artistRanking={artistRanking}
          genreRanking={genreRanking}
        />
      )}

      {canReset ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {resetMutation.isError ? (
            <ErrorState message={t('stats.resetError')} className="w-full" />
          ) : null}
          <p className="text-pretty text-support text-ink-secondary">
            {t('stats.resetBody')}
          </p>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="-ml-3.5 text-danger"
            disabled={resetMutation.isPending}
            onClick={() => setConfirmOpen(true)}
          >
            <RotateCcw aria-hidden className="size-4" />
            {t('stats.reset')}
          </Button>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title={t('stats.resetTitle')}
        description={t('stats.resetBody')}
        confirmLabel={t('stats.resetConfirm')}
        cancelLabel={t('common.cancel')}
        workingLabel={t('stats.resetWorking')}
        danger
        busy={resetMutation.isPending}
        onCancel={() => {
          if (resetMutation.isPending) {
            return
          }
          setConfirmOpen(false)
        }}
        onConfirm={() => resetMutation.mutate()}
      />
    </PageContainer>
  )
}
