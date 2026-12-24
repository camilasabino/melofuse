import { type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn, focusRing } from '@/lib/utils'

type SelectableChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean
  children: ReactNode
}

export function SelectableChip({
  selected,
  className,
  children,
  ...props
}: SelectableChipProps) {
  return (
    <button
      type="button"
      className={cn(
        'min-h-11 cursor-pointer rounded-control px-3.5 py-1.5 text-support font-medium transition-colors duration-150',
        focusRing,
        selected
          ? 'metal-cap font-semibold'
          : 'pit text-ink-secondary hover:text-ink',
        props.disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

type RemovableChipProps = Readonly<{
  label: string
  onRemove: () => void
  removeLabel: string
}>

export function RemovableChip({ label, onRemove, removeLabel }: RemovableChipProps) {
  return (
    <li className="animate-chip-in inline-flex max-w-full items-center gap-1 rounded-control bg-raised py-1 pr-1 pl-3 type-control font-medium text-ink shadow-[inset_0_1px_0_var(--color-control)]">
      <span className="min-w-0 break-words">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-hover-strong hover:text-ink disabled:pointer-events-none disabled:opacity-50',
          focusRing,
        )}
        aria-label={removeLabel}
      >
        <X aria-hidden className="size-4" />
      </button>
    </li>
  )
}

type SeedChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean
  children: ReactNode
}

export function SeedChip({
  active,
  className,
  children,
  ...props
}: SeedChipProps) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-9 items-center rounded-control px-3 py-0.5 text-caption font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        focusRing,
        active
          ? 'metal-cap font-semibold'
          : 'pit text-ink-secondary hover:text-ink',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function ClearAllButton({
  onClick,
  children,
}: Readonly<{
  onClick: () => void
  children: ReactNode
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex min-h-11 items-center rounded-control px-2.5 type-control font-medium text-ink-secondary transition-colors hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-50',
        focusRing,
      )}
    >
      {children}
    </button>
  )
}
