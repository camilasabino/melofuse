import { cn } from '@/lib/utils'

const HUBS = [19, 37] as const

export function PlaylistCoverFallback({ className }: Readonly<{ className?: string }>) {
  return (
    <span
      aria-hidden
      className={cn('relative block size-14 shrink-0 overflow-hidden rounded-art', className)}
    >
      <svg viewBox="0 0 56 56" focusable="false" className="brand-art size-full">
        <rect width="56" height="56" className="fill-field" />
        <rect
          x="4"
          y="12"
          width="48"
          height="32"
          rx="2.5"
          strokeWidth=".75"
          className="fill-selected-strong stroke-control"
        />
        <path d="M15 44 16.5 38.5H39.5L41 44Z" className="fill-panel" />
        <rect x="7" y="14.5" width="42" height="22" rx="1.5" className="fill-label-raw" />
        <rect x="7" y="32" width="42" height="1.25" className="fill-print/35" />
        <rect x="7" y="34" width="42" height="1" className="fill-print/35" />
        <rect x="13" y="20" width="30" height="10" rx="5" className="fill-print" />
        <rect x="23" y="22" width="10" height="6" rx=".75" className="fill-selected-strong" />
        {HUBS.map((x) => (
          <g key={x}>
            <circle cx={x} cy="25" r="3.5" className="fill-paper" />
            <circle cx={x} cy="25" r="1.4" className="fill-print" />
          </g>
        ))}
      </svg>
    </span>
  )
}
