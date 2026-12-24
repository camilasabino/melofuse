import { Handwritten } from '@/components/brand/handwritten'
import { cn } from '@/lib/utils'

export type RecipeSummaryItem = Readonly<{
  label: string
  value: string
}>

type RecipeSummaryProps = Readonly<{
  items: readonly RecipeSummaryItem[]
  layout?: 'inline' | 'flow'
  className?: string
}>

export function RecipeSummary({ items, layout = 'inline', className }: RecipeSummaryProps) {
  return (
    <dl
      className={cn(
        layout === 'flow'
          ? 'grid grid-cols-2 gap-x-6 gap-y-3 @min-[40rem]/stage:flex @min-[40rem]/stage:flex-wrap @min-[40rem]/stage:gap-x-8'
          : 'grid gap-2.5',
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className={cn(
            'grid min-w-0',
            layout === 'inline' && 'grid-cols-[6.5rem_minmax(0,1fr)] gap-3 type-control',
            layout === 'flow' && 'content-start gap-px @min-[40rem]/stage:max-w-72',
          )}
        >
          <dt className={cn('text-ink-secondary', layout !== 'inline' && 'type-caption')}>{item.label}</dt>
          <dd className="m-0 min-w-0 text-pretty font-medium text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function FactRows({
  items,
}: Readonly<{ items: readonly RecipeSummaryItem[] }>) {
  return (
    <dl className="fact-rows">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt className="text-support text-ink-secondary">{label}</dt>
          <dd className="m-0 text-ink">
            <Handwritten>{value}</Handwritten>
          </dd>
        </div>
      ))}
    </dl>
  )
}
