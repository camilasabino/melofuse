import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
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
  imageUrl?: string | null
  leading?: ReactNode
  href?: string | null
  linkLabel?: string
  highlighted?: boolean
  className?: string
}>

export function RemovableChip({
  label,
  onRemove,
  removeLabel,
  imageUrl,
  leading,
  href,
  linkLabel,
  highlighted,
  className,
}: RemovableChipProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const visibleUrl = imageUrl && imageUrl !== failedUrl ? imageUrl : null
  return (
    <li
      className={cn(
        'animate-chip-in inline-flex max-w-full items-center gap-2.5 rounded-control bg-tile p-1.5 type-control font-medium text-ink',
        highlighted
          ? 'shadow-[inset_0_0_0_2px_var(--color-accent)]'
          : 'shadow-[inset_0_1px_0_var(--color-control)]',
        className,
      )}
    >
      {leading}
      {visibleUrl ? (
        <img
          src={visibleUrl}
          alt=""
          onError={() => setFailedUrl(visibleUrl)}
          className="size-8 rounded-full object-cover"
        />
      ) : null}
      {!visibleUrl && !leading ? (
        <span className="flex size-8 items-center justify-center rounded-full bg-selected-strong text-support font-semibold text-ink">
          {label.slice(0, 1)}
        </span>
      ) : null}
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkLabel}
          title={label}
          className={cn(
            'min-w-0 max-w-[min(18rem,calc(100vw-7rem))] truncate rounded-sm py-0.5 underline-offset-4 hover:underline',
            focusRing,
          )}
        >
          {label}
        </a>
      ) : (
        <span className="min-w-0 max-w-[min(18rem,calc(100vw-7rem))] truncate" title={label}>
          {label}
        </span>
      )}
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
        'inline-flex min-h-9 items-center rounded-control px-2.5 text-caption font-medium text-ink-secondary transition-colors hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-50',
        focusRing,
      )}
    >
      {children}
    </button>
  )
}
