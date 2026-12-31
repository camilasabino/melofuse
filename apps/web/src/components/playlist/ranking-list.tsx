import { type ReactNode, useLayoutEffect, useRef } from 'react'
import type { RankedSeedUsage } from '@/lib/api'
import { ChevronDown } from 'lucide-react'
import { Handwritten } from '@/components/brand/handwritten'
import { RankingGroup, type SeedLeading } from '@/components/playlist/ranking-group'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/feedback'
import { Spinner } from '@/components/ui/spinner'
import { useT } from '@/i18n/use-t'
import { type RevealedTies, tiedGroups } from '@/lib/usage-stats'

export type RankingPagination = Readonly<{
  items: RankedSeedUsage[]
  expandedTotal: number | null
  hasMore: boolean
  isLoading: boolean
  hasFailed: boolean
  showMore: () => void
  revealed: RevealedTies
  reveal: (useCount: number, names: number) => void
}>

type PaginationCopy = Readonly<{
  showMoreLabel: string
  retryLabel: string
  errorMessage: string
  shownMessage: (shown: number, total: number) => string
  tiedLabel: (count: number) => string
}>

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
  leading: SeedLeading
  displayName: (item: RankedSeedUsage) => ReactNode
  footer?: ReactNode
  pagination?: RankingPagination
  copy: PaginationCopy
}>) {
  const t = useT()
  const listRef = useRef<HTMLOListElement>(null)
  const firstNewRow = useRef<number | null>(null)
  const groups = tiedGroups(items)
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
      const entries = [...(listRef.current?.querySelectorAll<HTMLElement>('[data-start]') ?? [])]
      entries.findLast((entry) => Number(entry.dataset.start) <= index)?.focus()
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
          {groups.map((group, position) => (
            <RankingGroup
              key={group.useCount}
              group={group}
              position={position}
              max={max}
              isFocusable={pagination !== undefined}
              revealed={pagination?.revealed.get(group.useCount)}
              tiedLabel={copy.tiedLabel}
              onReveal={(names) => pagination?.reveal(group.useCount, names)}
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
