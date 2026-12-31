import { useCallback, useEffect, useState } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import type { UsageRankingKind } from '@melofuse/contracts'
import { api, ApiError, type RankedSeedUsage } from '@/lib/api'
import {
  type RevealedTies,
  uniqueBySeedKey,
  USAGE_STATS_QUERY_KEY,
} from '@/lib/usage-stats'

function rankingQueryKey(kind: UsageRankingKind) {
  return [...USAGE_STATS_QUERY_KEY, 'ranking', kind]
}

function isEndpointUnavailable(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    error.code === 'NOT_FOUND'
  )
}

export function useUsageRanking(
  kind: UsageRankingKind,
  firstPage: RankedSeedUsage[],
  total: number,
) {
  const queryClient = useQueryClient()
  const [requested, setRequested] = useState(false)
  const [revealed, setRevealed] = useState<RevealedTies>(() => new Map())
  const query = useInfiniteQuery({
    queryKey: rankingQueryKey(kind),
    queryFn: ({ pageParam }) => api.getUsageRanking(kind, pageParam),
    initialPageParam: firstPage.length,
    getNextPageParam: (page, _pages, offset) => {
      const next = offset + page.items.length
      return page.items.length > 0 && next < page.total ? next : undefined
    },
    enabled: requested,
    gcTime: 0,
  })

  const data = requested ? query.data : undefined
  const pages =
    data?.pages.map((page, index) => ({
      offset: data.pageParams[index] as number,
      items: page.items,
    })) ?? []
  const isLoading =
    requested && (query.isLoading || query.isFetchingNextPage)
  const isUnavailable = requested && isEndpointUnavailable(query.error)
  const isOutdated = pages.some((page) => page.items.length === 0)

  const collapse = useCallback(() => {
    setRequested(false)
    setRevealed(new Map())
    queryClient.removeQueries({ queryKey: rankingQueryKey(kind) })
  }, [kind, queryClient])

  useEffect(() => {
    if (!isOutdated) {
      return
    }

    collapse()
    void queryClient.invalidateQueries({
      queryKey: USAGE_STATS_QUERY_KEY,
      exact: true,
    })
  }, [isOutdated, collapse, queryClient])

  function showMore() {
    if (isLoading) {
      return
    }
    if (!requested) {
      setRequested(true)
      return
    }
    if (data) {
      void query.fetchNextPage()
    } else {
      void query.refetch()
    }
  }

  const reveal = useCallback((useCount: number, names: number) => {
    setRevealed((current) => new Map(current).set(useCount, names))
  }, [])

  return {
    pages,
    items: uniqueBySeedKey([
      ...firstPage,
      ...pages.flatMap((page) => page.items),
    ]),
    expandedTotal: data?.pages.at(-1)?.total ?? null,
    hasMore:
      !isUnavailable &&
      (data ? query.hasNextPage : total > firstPage.length),
    isLoading,
    hasFailed:
      requested &&
      !isLoading &&
      !isUnavailable &&
      (query.isLoadingError || query.isFetchNextPageError),
    showMore,
    revealed,
    reveal,
    collapse,
  }
}
