import { cn } from '@/lib/utils'

const LABEL_CLASSES = ['fill-way-mix', 'fill-way-discover', 'fill-way-ai', 'fill-label-raw'] as const

function labelClassFor(id: string): string {
  let hash = 0
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) % LABEL_CLASSES.length
  }
  return LABEL_CLASSES[hash]
}

export function PlaylistCoverFallback({
  id,
  className,
}: Readonly<{ id: string; className?: string }>) {
  return (
    <span
      aria-hidden
      className={cn('relative block size-14 shrink-0 overflow-hidden rounded-art', className)}
    >
      <svg viewBox="0 0 56 56" focusable="false" className="brand-art size-full">
        <rect width="56" height="56" className="fill-selected-strong" />
        <rect x="5" y="8" width="46" height="40" rx="2.5" className={labelClassFor(id)} />
        <rect x="5" y="39" width="46" height="2.5" className="fill-print" />
        <rect x="5" y="43" width="46" height="1.5" className="fill-seed-2" />
        <rect x="10" y="19" width="36" height="17" rx="8.5" className="fill-print" />
        <circle cx="18.5" cy="27.5" r="5" className="fill-paper" />
        <circle cx="37.5" cy="27.5" r="5" className="fill-paper" />
        <circle cx="18.5" cy="27.5" r="2" className="fill-print" />
        <circle cx="37.5" cy="27.5" r="2" className="fill-print" />
      </svg>
    </span>
  )
}
