import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RotateCcw } from 'lucide-react'
import { api } from '@/lib/api'
import { UsageStatsView } from '@/components/playlist/usage-stats'
import { ErrorState, LoadingState } from '@/components/ui/feedback'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useT } from '@/i18n/use-t'
import { useStatsArtistArtwork } from '@/hooks/use-stats-artist-artwork'
import { useUsageRanking } from '@/hooks/use-usage-ranking'
import { isUsageStatsEmpty, USAGE_STATS_QUERY_KEY } from '@/lib/usage-stats'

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
  const artwork = useStatsArtistArtwork([
    { offset: 0, items: data?.topArtists ?? [] },
    ...artistRanking.pages,
  ])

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

      {isLoading && <LoadingState label={t('stats.loading')} />}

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
        <div className="space-y-3 border-t border-divider pt-6">
          <p className="max-w-[62ch] text-pretty text-ink-secondary">
            {t('stats.resetBody')}
          </p>
          {resetMutation.isError ? (
            <ErrorState message={t('stats.resetError')} />
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="danger"
            disabled={resetMutation.isPending}
            onClick={() => setConfirmOpen(true)}
          >
            <RotateCcw aria-hidden className="size-3.5" />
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
