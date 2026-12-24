import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from 'react'
import type { RankedSeedUsage } from '@/lib/api'
import { ChevronDown } from 'lucide-react'
import { Handwritten } from '@/components/brand/handwritten'
import { seedInk } from '@/components/playlist/song-ink'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/feedback'
import { Spinner } from '@/components/ui/spinner'
import { useT } from '@/i18n/use-t'
import { barWidthPercent, competitionRanks } from '@/lib/usage-stats'
import { cn, focusRing } from '@/lib/utils'

export type RankingPagination = Readonly<{
  items: RankedSeedUsage[]
  expandedTotal: number | null
  hasMore: boolean
  isLoading: boolean
  hasFailed: boolean
  showMore: () => void
}>

type PaginationCopy = Readonly<{
  showMoreLabel: string
  retryLabel: string
  errorMessage: string
  shownMessage: (shown: number, total: number) => string
}>

const MAX_METER_BLOCKS = 20

function RankBarRow({
  item,
  position,
  rank,
  max,
  isFocusable,
  leading,
  displayName,
}: Readonly<{
  item: RankedSeedUsage
  position: number
  rank: number
  max: number
  isFocusable: boolean
  leading: (item: RankedSeedUsage, position: number) => ReactNode
  displayName: (item: RankedSeedUsage) => ReactNode
}>) {
  const t = useT()
  const countLabel =
    item.useCount === 1
      ? t('stats.useCountOne')
      : t('stats.useCountMany', { count: item.useCount })

  return (
    <li
      tabIndex={isFocusable ? -1 : undefined}
      style={{ '--rank-ink': seedInk(position) } as CSSProperties}
      className={cn(
        'flex items-center gap-3 py-2.5 focus-visible:rounded-control',
        focusRing,
      )}
    >
      <span className="type-digits min-w-5 shrink-0 text-[1.0625rem] text-(--rank-ink)">
        {rank}
      </span>
      {leading(item, position)}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <span
            className="min-w-0 line-clamp-2 type-control font-semibold text-ink [overflow-wrap:anywhere]"
            title={item.name}
          >
            {displayName(item)}
          </span>
          <span className="type-caption shrink-0 tabular-nums text-ink-secondary">
            {countLabel}
          </span>
        </div>
        <div
          aria-hidden
          className="level-meter"
          data-blocks={max <= MAX_METER_BLOCKS ? max : undefined}
          style={{ '--blocks': max } as CSSProperties}
        >
          <span style={{ width: `${barWidthPercent(item.useCount, max)}%` }} />
        </div>
      </div>
    </li>
  )
}

export function RankingList({
  title,
  items,
  empty,
  leading,
  displayName,
  footer,
  pagination,
  copy,
}: Readonly<{
  title: string
  items: RankedSeedUsage[]
  empty: string
  leading: (item: RankedSeedUsage, position: number) => ReactNode
  displayName: (item: RankedSeedUsage) => ReactNode
  footer?: ReactNode
  pagination?: RankingPagination
  copy: PaginationCopy
}>) {
  const t = useT()
  const listRef = useRef<HTMLOListElement>(null)
  const firstNewRow = useRef<number | null>(null)
  const ranks = competitionRanks(items)
  const max = items.reduce(
    (highest, item) => Math.max(highest, item.useCount),
    0,
  )
  const hasMore = pagination?.hasMore ?? false
  const isLoading = pagination?.isLoading ?? false

  useLayoutEffect(() => {
    const index = firstNewRow.current
    if (index === null || isLoading || (hasMore && items.length <= index)) {
      return
    }

    firstNewRow.current = null
    if (!hasMore && document.activeElement === document.body) {
      const row = listRef.current?.children[Math.min(index, items.length - 1)]
      if (row instanceof HTMLElement) {
        row.focus()
      }
    }
  }, [hasMore, isLoading, items.length])

  return (
    <section className="panel-face min-w-0 space-y-2 px-3.5 pb-4 pt-4 sm:px-4.5">
      <h2 className="type-title text-seed-2">
        <Handwritten>{title}</Handwritten>
      </h2>
      {items.length === 0 ? (
        <p className="type-caption text-ink-secondary">{empty}</p>
      ) : (
        <ol ref={listRef} className="divide-y divide-divider">
          {items.map((item, index) => (
            <RankBarRow
              key={item.seedKey || item.name}
              item={item}
              position={index}
              rank={ranks[index]}
              max={max}
              isFocusable={pagination !== undefined}
              leading={leading}
              displayName={displayName}
            />
          ))}
        </ol>
      )}
      {pagination?.hasFailed ? (
        <ErrorState message={copy.errorMessage} messageRole="alert" />
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 empty:hidden">
        {pagination && hasMore ? (
          <Button
            size="sm"
            variant="ghost"
            aria-label={
              pagination.hasFailed ? copy.retryLabel : copy.showMoreLabel
            }
            aria-disabled={isLoading}
            className="-ml-2 px-2 aria-disabled:opacity-50"
            onClick={() => {
              firstNewRow.current = items.length
              pagination.showMore()
            }}
          >
            {isLoading ? (
              <Spinner size="sm" className="text-current" />
            ) : (
              <ChevronDown aria-hidden className="size-4" />
            )}
            {pagination.hasFailed ? t('common.retry') : t('stats.showMore')}
          </Button>
        ) : null}
        {items.length > 0 ? footer : null}
      </div>
      {pagination ? (
        <p role="status" className="sr-only">
          {pagination.expandedTotal === null
            ? ''
            : copy.shownMessage(items.length, pagination.expandedTotal)}
        </p>
      ) : null}
    </section>
  )
}
