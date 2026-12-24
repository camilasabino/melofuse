import type { ComponentProps } from 'react'
import { Check } from 'lucide-react'
import { cn, focusRing } from '@/lib/utils'

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type'>

export function Checkbox({ className, ...props }: Readonly<CheckboxProps>) {
  return (
    <span className={cn('relative inline-flex size-5.5 shrink-0', className)}>
      <input
        type="checkbox"
        className={cn(
          'peer size-5.5 cursor-pointer appearance-none rounded-label border-[1.5px] border-control bg-pit hover:border-control-hover',
          'checked:border-accent checked:bg-accent checked:hover:border-accent-hover checked:hover:bg-accent-hover',
          'disabled:cursor-not-allowed disabled:opacity-50',
          focusRing,
        )}
        {...props}
      />
      <Check
        aria-hidden
        strokeWidth={3}
        className="pointer-events-none absolute inset-0 m-auto size-3.5 text-on-accent opacity-0 peer-checked:opacity-100"
      />
    </span>
  )
}

export function CheckboxIndicator({ checked }: Readonly<{ checked: boolean }>) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-5.5 shrink-0 items-center justify-center rounded-label border-[1.5px]',
        checked ? 'border-accent bg-accent' : 'border-control bg-pit',
      )}
    >
      {checked ? <Check strokeWidth={3} className="size-3.5 text-on-accent" /> : null}
    </span>
  )
}
