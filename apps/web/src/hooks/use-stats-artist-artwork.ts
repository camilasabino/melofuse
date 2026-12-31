import { useQueries, type UseQueryResult } from '@tanstack/react-query'
import type { ArtistImages } from '@melofuse/contracts'
import { api, type RankedSeedUsage } from '@/lib/api'
import { USAGE_STATS_QUERY_KEY } from '@/lib/usage-stats'

const ARTIST_IMAGES_STALE_TIME_MS = 5 * 60_000
/* What the API answers per request, even when a ranking page is longer. */
const ARTIST_IMAGES_PAGE_SIZE = 10

type ArtistPage = Readonly<{ offset: number; items: RankedSeedUsage[] }>

function mergeArtwork(results: UseQueryResult<ArtistImages>[]) {
  const images: Record<string, string> = {}
  const urls: Record<string, string> = {}
  for (const { data } of results) {
    Object.assign(images, data?.images)
    Object.assign(urls, data?.urls)
  }
  return { images, urls }
}

function imagePages({ offset, items }: ArtistPage): ArtistPage[] {
  return Array.from(
    { length: Math.ceil(items.length / ARTIST_IMAGES_PAGE_SIZE) },
    (_, index) => {
      const start = index * ARTIST_IMAGES_PAGE_SIZE
      return {
        offset: offset + start,
        items: items.slice(start, start + ARTIST_IMAGES_PAGE_SIZE),
      }
    },
  )
}

export function useStatsArtistArtwork(
  pages: readonly ArtistPage[],
  shown: ReadonlySet<string>,
) {
  return useQueries({
    queries: pages
      .flatMap(imagePages)
      .filter((page) => page.items.some((item) => shown.has(item.seedKey)))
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
