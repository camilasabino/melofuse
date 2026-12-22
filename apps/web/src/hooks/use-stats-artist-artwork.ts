import { useQueries, type UseQueryResult } from '@tanstack/react-query'
import type { ArtistImages } from '@melofuse/contracts'
import { api, type RankedSeedUsage } from '@/lib/api'
import { USAGE_STATS_QUERY_KEY } from '@/lib/usage-stats'

const ARTIST_IMAGES_STALE_TIME_MS = 5 * 60_000

function mergeArtwork(results: UseQueryResult<ArtistImages>[]) {
  const images: Record<string, string> = {}
  const urls: Record<string, string> = {}
  for (const { data } of results) {
    Object.assign(images, data?.images)
    Object.assign(urls, data?.urls)
  }
  return { images, urls }
}

export function useStatsArtistArtwork(
  pages: readonly { offset: number; items: RankedSeedUsage[] }[],
) {
  return useQueries({
    queries: pages
      .filter((page) => page.items.length > 0)
      .map(({ offset, items }) => ({
        queryKey: [
          ...USAGE_STATS_QUERY_KEY,
          'artist-images',
          items.map((item) => item.seedKey),
        ],
        queryFn: () => api.getStatsArtistImages(offset),
        staleTime: ARTIST_IMAGES_STALE_TIME_MS,
        retry: false,
      })),
    combine: mergeArtwork,
  })
}
