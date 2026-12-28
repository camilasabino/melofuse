import type { CSSProperties, ReactNode } from 'react'
import { RangeInput } from '@/components/ui/range-input'

type FaderScale = Readonly<{
  label: string
  min: number
  max: number
  value: number
  valueText: string
  /* Span of the track, when it is wider than what can be selected. */
  scale?: Readonly<{ min: number; max: number }>
}>

type FaderProps = FaderScale &
  Readonly<{
    id: string
    describedBy?: string
    disabled?: boolean
    children?: ReactNode
    onChange: (value: number) => void
    onBlur?: () => void
  }>

export function Fader({
  id,
  label,
  min,
  max,
  scale,
  value,
  valueText,
  describedBy,
  disabled,
  onChange,
  onBlur,
  children,
}: FaderProps) {
  return (
    <div className="size-field fader">
      <div className="size-head">
        <label htmlFor={id} className="type-label">
          {label}
        </label>
        <FaderValue text={valueText} />
      </div>
      <FaderSlot min={min} max={max} value={value} scale={scale}>
        <RangeInput
          id={id}
          min={min}
          max={max}
          value={value}
          valueText={valueText}
          describedBy={describedBy}
          disabled={disabled}
          onChange={onChange}
          onBlur={onBlur}
          className="fader-input"
        />
      </FaderSlot>
      {children}
    </div>
  )
}

export function FaderPreview({ label, min, max, value, valueText }: FaderScale) {
  return (
    <div className="size-field fader">
      <div className="size-head">
        <p className="type-label">{label}</p>
        <FaderValue text={valueText} />
      </div>
      <FaderSlot min={min} max={max} value={value}>
        <span aria-hidden className="fader-cap" />
      </FaderSlot>
    </div>
  )
}

/* Emphasizes the digits wherever each language puts them. */
function FaderValue({ text }: Readonly<{ text: string }>) {
  return (
    <span className="size-value">
      {text.split(/(\d+)/).map((part, index) =>
        index % 2 === 1 ? <b key={index}>{part}</b> : part,
      )}
    </span>
  )
}

function FaderSlot({
  min,
  max,
  value,
  scale = { min, max },
  children,
}: Readonly<Pick<FaderScale, 'min' | 'max' | 'value' | 'scale'> & { children: ReactNode }>) {
  const cells = {
    '--fader-cells': scale.max - scale.min + 1,
    '--fader-at': value - scale.min,
    '--fader-from': min - scale.min,
    '--fader-to': max - scale.min,
  }

  return (
    <div className="fader-slot" style={cells as CSSProperties}>
      <span aria-hidden className="fader-lamps" />
      {children}
    </div>
  )
}
