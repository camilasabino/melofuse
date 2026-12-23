import type { CSSProperties } from 'react'
import { dialMarks } from '@/components/ui/dial-marks'
import { clampToRange, RangeInput } from '@/components/ui/range-input'

type DialProps = Readonly<{
  id: string
  label: string
  hint?: string
  min: number
  max: number
  value: number
  valueText: string
  onChange: (value: number) => void
  onBlur?: () => void
  readOnly?: boolean
}>

export function Dial({
  id,
  label,
  hint,
  min,
  max,
  value,
  valueText,
  onChange,
  onBlur,
  readOnly = false,
}: DialProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const span = Math.max(1, max - min)
  const position = (mark: number) => (clampToRange(mark, min, max) - min) / span

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <label htmlFor={readOnly ? undefined : id} className="type-label">
          {label}
        </label>
        <span className="dial-value">{valueText}</span>
      </div>
      {readOnly ? null : (
        <div
          className="dial-scale"
          style={{ '--at': position(value), '--intervals': span } as CSSProperties}
        >
          <div aria-hidden className="dial-numbers">
            {dialMarks(min, max).map((mark) => (
              <span key={mark} style={{ '--at': position(mark) } as CSSProperties}>
                {mark}
              </span>
            ))}
          </div>
          <RangeInput
            id={id}
            min={min}
            max={max}
            value={value}
            valueText={valueText}
            describedBy={hintId}
            onChange={onChange}
            onBlur={onBlur}
            className="dial-input"
          />
          <span aria-hidden className="dial-needle" />
        </div>
      )}
      {hint ? (
        <p id={hintId} className="type-caption">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
