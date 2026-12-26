import type { CSSProperties, ReactNode } from 'react'
import { RangeInput } from '@/components/ui/range-input'

type FaderScale = Readonly<{
  label: string
  min: number
  max: number
  value: number
  valueText: string
}>

type FaderProps = FaderScale &
  Readonly<{
    id: string
    onChange: (value: number) => void
    onBlur?: () => void
  }>

export function Fader({ id, label, min, max, value, valueText, onChange, onBlur }: FaderProps) {
  return (
    <div className="size-field fader">
      <div className="size-head">
        <label htmlFor={id} className="type-label">
          {label}
        </label>
        <FaderValue text={valueText} />
      </div>
      <FaderSlot min={min} max={max} value={value}>
        <RangeInput
          id={id}
          min={min}
          max={max}
          value={value}
          valueText={valueText}
          onChange={onChange}
          onBlur={onBlur}
          className="fader-input"
        />
      </FaderSlot>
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
  children,
}: Readonly<{ min: number; max: number; value: number; children: ReactNode }>) {
  const scale = { '--fader-cells': max - min + 1, '--fader-at': value - min }

  return (
    <div className="fader-slot" style={scale as CSSProperties}>
      <span aria-hidden className="fader-lamps" />
      {children}
    </div>
  )
}
