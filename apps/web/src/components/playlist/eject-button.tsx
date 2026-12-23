import { X } from 'lucide-react'
import { cn, focusRing } from '@/lib/utils'

export function EjectButton({
  label,
  onClick,
  className,
}: Readonly<{ label: string; onClick: () => void; className?: string }>) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'eject flex size-11 shrink-0 items-center justify-center rounded-control transition-colors disabled:pointer-events-none disabled:opacity-50',
        focusRing,
        className,
      )}
    >
      <X aria-hidden className="size-4.5" />
    </button>
  )
}
