import type { CSSProperties } from 'react'
import { CASSETTE_REEL_PATH } from '@/components/brand/melofuse-isotype'
import { tapePackRadius } from '@/components/brand/tape-pack'
import './melofusing-reels.css'

const PACK = { empty: 118, full: 330 } as const
const REEL_Y = 330
const SUPPLY_X = 340
const TAKE_UP_X = 1100

export type MelofusingReelsProps = Readonly<{
  found: number
  total: number
  inks: readonly string[]
}>

function packStyle(radius: number): CSSProperties {
  return { transform: `scale(${radius / PACK.full})` }
}

function Hub({ x }: Readonly<{ x: number }>) {
  return (
    <svg
      viewBox="-48 -48 96 96"
      data-part="hub"
      className="melofusing-hub motion-safe:animate-hub"
      style={{ '--reel-x': x } as CSSProperties}
    >
      <path d={CASSETTE_REEL_PATH} fillRule="evenodd" />
    </svg>
  )
}

export function MelofusingReels({ found, total, inks }: MelofusingReelsProps) {
  const share = found / total
  const supply = tapePackRadius(1 - share, PACK)
  const takeUp = tapePackRadius(share, PACK)
  const inkOf = (ring: number) => inks[ring % inks.length]

  return (
    <>
      <div aria-hidden className="melofusing-lights" />
      <div aria-hidden className="melofusing-reels">
        <div className="melofusing-machine">
          <svg viewBox="0 0 1440 700" focusable="false" className="melofusing-tape">
            <path
              className="melofusing-strand"
              d={`M720 652H300c-120-12 ${40 - supply}-130 ${40 - supply}-322`}
            />
            <path
              className="melofusing-strand"
              style={found > 0 ? { stroke: inkOf(found - 1) } : undefined}
              d={`M720 652H1140c120-12 ${takeUp - 40}-130 ${takeUp - 40}-322`}
            />
            <g transform={`translate(${SUPPLY_X} ${REEL_Y})`}>
              <circle
                r={PACK.full}
                className="melofusing-pack"
                style={packStyle(supply)}
              />
            </g>
            <g transform={`translate(${TAKE_UP_X} ${REEL_Y})`}>
              <circle
                r={PACK.full}
                className="melofusing-pack"
                style={packStyle(takeUp)}
              />
              {Array.from({ length: found }, (_, ring) => (
                <circle
                  key={ring}
                  data-part="ring"
                  className="melofusing-ring"
                  r={tapePackRadius((ring + 0.5) / total, PACK)}
                  stroke={inkOf(ring)}
                />
              ))}
            </g>
            <rect x="672" y="636" width="96" height="70" rx="8" fill="var(--cap-lo)" />
            <rect
              x="706"
              y="628"
              width="28"
              height="18"
              rx="3"
              fill="var(--color-paper)"
            />
          </svg>
          <Hub x={SUPPLY_X} />
          <Hub x={TAKE_UP_X} />
        </div>
      </div>
    </>
  )
}
