import { Handwritten } from '@/components/brand/handwritten'

export type RecipeSummaryItem = Readonly<{
  label: string
  value: string
}>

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
