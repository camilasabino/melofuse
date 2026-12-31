import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMediaQuery } from '@/hooks/use-media-query'
import { pageSlots } from '@/lib/pagination'
import { cn, focusRing } from '@/lib/utils'

export type PaginationLabels = Readonly<{
  navigation: string
  previous: string
  next: string
  page: (page: number) => string
}>

const ROOMY_QUERY = '(min-width: 40rem)'

export function Pagination({
  page,
  pageCount,
  labels,
  onChange,
}: Readonly<{
  page: number
  pageCount: number
  labels: PaginationLabels
  onChange: (page: number) => void
}>) {
  const siblings = useMediaQuery(ROOMY_QUERY) ? 1 : 0

  /* The end keys stay focusable, so paging with the keyboard never drops the focus. */
  function step(target: number) {
    if (target >= 1 && target <= pageCount) {
      onChange(target)
    }
  }

  return (
    <nav aria-label={labels.navigation} className="pager">
      <button
        type="button"
        className={cn('pager-key', focusRing)}
        aria-disabled={page <= 1}
        onClick={() => step(page - 1)}
      >
        <ChevronLeft aria-hidden className="size-4 shrink-0" />
        <span className="max-sm:sr-only">{labels.previous}</span>
      </button>
      <ol>
        {pageSlots(page, pageCount, siblings).map((slot) =>
          typeof slot === 'number' ? (
            <li key={slot}>
              <button
                type="button"
                className={cn('pager-key type-digits', focusRing)}
                aria-current={slot === page ? 'page' : undefined}
                aria-label={labels.page(slot)}
                onClick={() => step(slot)}
              >
                {slot}
              </button>
            </li>
          ) : (
            <li key={slot} aria-hidden className="pager-gap">
              …
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className={cn('pager-key', focusRing)}
        aria-disabled={page >= pageCount}
        onClick={() => step(page + 1)}
      >
        <span className="max-sm:sr-only">{labels.next}</span>
        <ChevronRight aria-hidden className="size-4 shrink-0" />
      </button>
    </nav>
  )
}
