import type { RankedSeedUsage, UserUsageStats } from '@melofuse/contracts'

export const USAGE_STATS_QUERY_KEY = ['usage-stats'] as const

export function competitionRanks(
  items: readonly Pick<RankedSeedUsage, 'useCount'>[],
): number[] {
  const ranks: number[] = []
  for (const [index, item] of items.entries()) {
    const isTied = index > 0 && items[index - 1].useCount === item.useCount
    ranks.push(isTied ? ranks[index - 1] : index + 1)
  }
  return ranks
}

export function uniqueBySeedKey(
  items: readonly RankedSeedUsage[],
): RankedSeedUsage[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    if (seen.has(item.seedKey)) {
      return false
    }
    seen.add(item.seedKey)
    return true
  })
}

export function isUsageStatsEmpty(stats: UserUsageStats): boolean {
  return (
    stats.uniqueArtists === 0 &&
    stats.uniqueGenres === 0 &&
    stats.artistMixCount === 0 &&
    stats.genreMixCount === 0
  )
}

export function barWidthPercent(count: number, max: number): number {
  if (max <= 0 || count <= 0) {
    return 0
  }
  return Math.min(100, (count / max) * 100)
}
