import type { RankedSeedUsage, UserUsageStats } from '@melofuse/contracts'

export const USAGE_STATS_QUERY_KEY = ['usage-stats'] as const

export type TiedGroup<T> = Readonly<{
  /* Dense ranking: a tie takes one position, however many rows it holds. */
  rank: number
  useCount: number
  start: number
  members: T[]
}>

export function tiedGroups<T extends Pick<RankedSeedUsage, 'useCount'>>(
  items: readonly T[],
): TiedGroup<T>[] {
  const groups: TiedGroup<T>[] = []
  for (const [index, item] of items.entries()) {
    const last = groups.at(-1)
    if (last?.useCount === item.useCount) {
      last.members.push(item)
    } else {
      groups.push({ rank: groups.length + 1, useCount: item.useCount, start: index, members: [item] })
    }
  }
  return groups
}

/* Fills whole rows at two and three columns. */
export const TIE_PREVIEW = 6
export const TIE_STEP = 12
/* A toggle that would hide fewer names than this is not worth its own row. */
const SMALLEST_FOLD = 3

export function shownInTie(size: number, revealed = TIE_PREVIEW): number {
  return size - revealed < SMALLEST_FOLD ? size : revealed
}

export type RevealedTies = ReadonlyMap<number, number>

export function shownSeedKeys(
  items: readonly RankedSeedUsage[],
  revealed: RevealedTies,
): Set<string> {
  return new Set(
    tiedGroups(items).flatMap(({ useCount, members }) =>
      members
        .slice(0, shownInTie(members.length, revealed.get(useCount)))
        .map(({ seedKey }) => seedKey),
    ),
  )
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
