import { useId, type ReactNode } from 'react'
import { CASSETTE_REEL_PATH } from '@/components/brand/melofuse-isotype'
import type { CreationMethodId } from '@/lib/creation-methods'
import { cn } from '@/lib/utils'

export type CassetteLabel = CreationMethodId | 'raw' | 'dead'

const LABEL_CLASS: Readonly<Record<CassetteLabel, string>> = {
  mix: 'fill-way-mix',
  discover: 'fill-way-discover',
  ai: 'fill-way-ai',
  raw: 'fill-label-raw',
  dead: 'fill-label-dead',
}

const REELS = [292, 708] as const
const REEL_CENTER_Y = 323
const REEL_SCALE = 1.21
const EMPTY_PACK_RADIUS = 72
const FULL_PACK_RADIUS = 232
const SCREWS = [[34, 34], [966, 34], [34, 604], [966, 604], [500, 560]] as const
const HOLES = [[278, 596, 15], [388, 604, 11], [612, 604, 11], [722, 596, 15]] as const

type CassetteProps = Readonly<{
  label: CassetteLabel
  rightReelShare?: number
  turning?: boolean
  className?: string
  children?: ReactNode
}>

function packRadius(share: number): number {
  const area =
    EMPTY_PACK_RADIUS ** 2 +
    Math.min(1, Math.max(0, share)) * (FULL_PACK_RADIUS ** 2 - EMPTY_PACK_RADIUS ** 2)
  return Math.round(Math.sqrt(area) * 10) / 10
}

export function Cassette({
  label,
  rightReelShare = 0.5,
  turning = false,
  className,
  children,
}: CassetteProps) {
  const id = useId()
  const shellId = `${id}-shell`
  const windowId = `${id}-window`
  const packs = [packRadius(1 - rightReelShare), packRadius(rightReelShare)]
  const hasInk = label !== 'raw' && label !== 'dead'

  return (
    <div className={cn('relative @container aspect-[1000/638]', className)}>
      <svg
        viewBox="0 0 1000 638"
        aria-hidden
        focusable="false"
        data-label={label}
        className="brand-art absolute inset-0 size-full"
      >
        <defs>
          <linearGradient id={shellId} x2="0" y2="1">
            <stop offset="0" stopColor="#4a5fc4" />
            <stop offset=".06" stopColor="#2b3a8c" />
            <stop offset="1" stopColor="#18215a" />
          </linearGradient>
          <clipPath id={windowId}>
            <rect x="352" y="268" width="296" height="110" rx="10" />
          </clipPath>
        </defs>
        <path
          fill={`url(#${shellId})`}
          d="M30 0H970a30 30 0 0 1 30 30V600a38 38 0 0 1-38 38H38A38 38 0 0 1 0 600V30A30 30 0 0 1 30 0Z"
        />
        <path
          className="fill-none stroke-control"
          strokeWidth="3"
          d="M30 3H970a27 27 0 0 1 27 27V600a35 35 0 0 1-35 35H38A35 35 0 0 1 3 600V30A27 27 0 0 1 30 3Z"
        />
        <path
          className="fill-panel stroke-divider"
          strokeWidth="3"
          d="M196 638 222 522H778L804 638Z"
        />
        {SCREWS.map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} strokeWidth="3">
            <circle r="13" className="fill-canvas stroke-divider" />
            <path d="M-8 0H8M0-8V8" className="stroke-control-hover" />
          </g>
        ))}
        {HOLES.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} className="fill-rack" />
        ))}
        <rect x="52" y="44" width="896" height="448" rx="18" className={LABEL_CLASS[label]} />
        <rect x="52" y="398" width="896" height="22" className={hasInk ? 'fill-print' : 'fill-print/35'} />
        <rect x="52" y="428" width="896" height="16" className={hasInk ? 'fill-seed-2' : 'fill-print/35'} />
        <rect x="52" y="452" width="896" height="10" className={hasInk ? 'fill-accent' : 'fill-print/35'} />
        <rect x="212" y="244" width="576" height="158" rx="79" className="fill-print" />
        <g clipPath={`url(#${windowId})`}>
          <rect x="352" y="268" width="296" height="110" fill="#243082" />
          {REELS.map((x, index) => (
            <circle key={x} cx={x} cy={REEL_CENTER_Y} r={packs[index]} fill="#1c0f0d" stroke="#4a2a22" strokeWidth="3" />
          ))}
        </g>
        <rect
          x="352"
          y="268"
          width="296"
          height="110"
          rx="10"
          className="fill-none stroke-control-hover"
          strokeWidth="3"
        />
        {REELS.map((x) => (
          <g key={x} transform={`translate(${x} ${REEL_CENTER_Y}) scale(${REEL_SCALE})`}>
            <path
              d={CASSETTE_REEL_PATH}
              fillRule="evenodd"
              data-part="hub"
              className={cn('fill-paper', turning && 'motion-safe:animate-hub')}
            />
          </g>
        ))}
      </svg>
      {children ? (
        <div className="absolute inset-x-[8%] top-[8%] grid h-[29%] content-center overflow-hidden text-print">
          {children}
        </div>
      ) : null}
    </div>
  )
}
