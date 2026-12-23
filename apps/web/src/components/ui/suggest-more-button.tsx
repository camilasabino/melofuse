import { RefreshCw } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { cn, focusRing } from '@/lib/utils'

export function SuggestMoreButton({
  hasMore,
  fetching,
  moreLabel,
  doneLabel,
  onLoadMore,
}: Readonly<{
  hasMore: boolean
  fetching: boolean
  moreLabel: string
  doneLabel: string
  onLoadMore: () => void
}>) {
  return (
    <button
      type="button"
      disabled={fetching || !hasMore}
      onClick={onLoadMore}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-control px-2.5 type-control font-medium transition-colors hover:bg-hover disabled:pointer-events-none',
        hasMore ? 'text-ink' : 'text-ink-secondary',
        focusRing,
      )}
    >
      {fetching ? <Spinner size="sm" /> : null}
      {hasMore && !fetching ? <RefreshCw aria-hidden className="size-3.5" /> : null}
      {hasMore ? moreLabel : doneLabel}
    </button>
  )
}
