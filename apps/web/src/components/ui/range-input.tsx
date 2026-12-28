import type { KeyboardEvent } from 'react'

const ARROW_STEPS: Readonly<Record<string, 1 | -1>> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
}

export type RangeInputProps = Readonly<{
  id: string
  min: number
  max: number
  value: number
  valueText: string
  describedBy?: string
  disabled?: boolean
  onChange: (value: number) => void
  onBlur?: () => void
  className?: string
}>

export function clampToRange(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min
}

export function RangeInput({
  id,
  min,
  max,
  value,
  valueText,
  describedBy,
  disabled,
  onChange,
  onBlur,
  className,
}: RangeInputProps) {
  const current = clampToRange(value, min, max)

  // Browsers disagree on what left and right mean on a vertical range.
  function handleArrows(event: KeyboardEvent<HTMLInputElement>) {
    const step = ARROW_STEPS[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey) {
      return
    }
    event.preventDefault()
    const next = clampToRange(current + step, min, max)
    if (next !== current) {
      onChange(next)
    }
  }

  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={1}
      value={current}
      aria-valuetext={valueText}
      aria-describedby={describedBy}
      disabled={disabled}
      onKeyDown={handleArrows}
      onChange={(event) => {
        const next = event.currentTarget.valueAsNumber
        if (Number.isFinite(next)) {
          onChange(next)
        }
      }}
      onBlur={onBlur}
      className={className}
    />
  )
}
