import type { ButtonHTMLAttributes } from 'react'
import { cn, focusRing } from '@/lib/utils'

export type SwitchProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange'
> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

const trackClass =
  'relative inline-flex h-6.5 w-12.5 shrink-0 items-center rounded-label border'

const thumbClass =
  'pointer-events-none block h-5 w-5 rounded-[3px] bg-[linear-gradient(var(--cap-hi),var(--cap-lo))] transition-[translate] duration-100 ease-[steps(4)] forced-colors:bg-[ButtonText]'

function trackToneClass(checked: boolean) {
  return checked
    ? 'border-accent-hover bg-accent forced-colors:bg-[Highlight]'
    : 'border-control bg-pit hover:border-control-hover'
}

export function SwitchIndicator({
  checked,
  className,
}: Readonly<{ checked: boolean; className?: string }>) {
  return (
    <span
      aria-hidden
      className={cn(trackClass, trackToneClass(checked), className)}
    >
      <span
        className={cn(thumbClass, checked ? 'translate-x-6.5' : 'translate-x-0.5')}
      />
    </span>
  )
}

export function Switch({
  checked,
  onCheckedChange,
  className,
  disabled,
  id,
  ...props
}: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        trackClass,
        'cursor-pointer',
        focusRing,
        'disabled:cursor-not-allowed disabled:opacity-50',
        trackToneClass(checked),
        className,
      )}
      {...props}
    >
      <span
        className={cn(thumbClass, checked ? 'translate-x-6.5' : 'translate-x-0.5')}
      />
    </button>
  )
}
