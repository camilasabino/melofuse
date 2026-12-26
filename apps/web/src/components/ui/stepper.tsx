import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'
import { clampToRange } from '@/components/ui/range-input'

const HOLD_DELAY_MS = 400
const HOLD_REPEAT_MS = 90
const PAGE_STEP = 5

type StepperProps = Readonly<{
  id: string
  label: string
  min: number
  max: number
  value: number
  valueText: string
  decreaseLabel: string
  increaseLabel: string
  describedBy?: string
  disabled?: boolean
  onChange: (value: number) => void
  children?: ReactNode
}>

export function Stepper({
  id,
  label,
  min,
  max,
  value,
  valueText,
  decreaseLabel,
  increaseLabel,
  describedBy,
  disabled = false,
  onChange,
  children,
}: StepperProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const repeated = useRef(false)
  const typed = Number.parseInt(draft ?? '', 10)
  const current = Number.isFinite(typed) ? clampToRange(typed, min, max) : value

  const release = () => window.clearTimeout(timer.current)
  useEffect(() => release, [])

  function choose(next: number) {
    const chosen = clampToRange(next, min, max)
    setDraft(null)
    if (chosen !== value) {
      onChange(chosen)
    }
  }

  function commitDraft() {
    setDraft(null)
    if (Number.isFinite(typed)) {
      onChange(current)
    }
  }

  function hold(by: 1 | -1) {
    release()
    repeated.current = false
    let held = current
    const repeat = () => {
      const next = clampToRange(held + by, min, max)
      if (next === held) {
        return
      }
      held = next
      repeated.current = true
      setDraft(null)
      onChange(next)
      timer.current = window.setTimeout(repeat, HOLD_REPEAT_MS)
    }
    timer.current = window.setTimeout(repeat, HOLD_DELAY_MS)
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return
    }
    const targets: Readonly<Record<string, number>> = {
      ArrowUp: current + 1,
      ArrowDown: current - 1,
      PageUp: current + PAGE_STEP,
      PageDown: current - PAGE_STEP,
      Home: min,
      End: max,
    }
    if (event.key in targets) {
      event.preventDefault()
      choose(targets[event.key])
    } else if (event.key === 'Enter' && draft !== null) {
      event.preventDefault()
      commitDraft()
    } else if (event.key === 'Escape') {
      setDraft(null)
    }
  }

  /* A tap steps on click, so a swipe that starts on a key scrolls without changing the value. */
  const stepKey = (by: 1 | -1, name: string, icon: ReactNode) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={name}
      aria-controls={id}
      className="key key-blue stepper-key"
      disabled={disabled || (by < 0 ? value <= min : value >= max)}
      onPointerDown={(event) => event.button === 0 && hold(by)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        if (event.detail === 0 || !repeated.current) {
          choose(current + by)
        }
      }}
    >
      {icon}
    </button>
  )

  return (
    <div className="size-field stepper">
      <label htmlFor={id} className="type-label">
        {label}
      </label>
      <div className="stepper-keys">
        {stepKey(-1, decreaseLabel, <Minus aria-hidden />)}
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          role="spinbutton"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={draft === null ? valueText : undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          className="stepper-window"
          value={draft ?? String(value)}
          onFocus={(event) => event.currentTarget.select()}
          onClick={(event) => event.currentTarget.select()}
          onChange={(event) => setDraft(event.currentTarget.value.replace(/\D/g, '').slice(0, 2))}
          onBlur={commitDraft}
          onKeyDown={handleKey}
        />
        {stepKey(1, increaseLabel, <Plus aria-hidden />)}
      </div>
      {children}
    </div>
  )
}
