import { ClearAllButton } from '@/components/ui/chip'
import { Label } from '@/components/ui/label'

export function SelectionHeader({
  labelFor,
  label,
  count,
  max,
  clearLabel,
  onClear,
}: Readonly<{
  labelFor?: string
  label: string
  count: number
  max: number
  clearLabel: string
  onClear: () => void
}>) {
  return (
    <div className="flex min-h-8 items-center gap-2">
      {labelFor ? (
        <Label htmlFor={labelFor}>{label}</Label>
      ) : (
        <span className="type-label text-ink">{label}</span>
      )}
      <span className="type-caption rounded-full bg-selected px-2 py-0.5 tabular-nums text-ink-secondary">
        {count}/{max}
      </span>
      {count > 0 ? (
        <span className="ml-auto">
          <ClearAllButton onClick={onClear}>{clearLabel}</ClearAllButton>
        </span>
      ) : null}
    </div>
  )
}
