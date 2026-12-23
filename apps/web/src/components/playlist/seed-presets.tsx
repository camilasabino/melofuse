import type { CSSProperties } from 'react'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { EjectButton } from '@/components/playlist/eject-button'
import { SeedName } from '@/components/playlist/seed-name'
import { seedInk } from '@/components/playlist/song-ink'

const MAX_UPRIGHT_TEXT_LENGTH = 40

function fitsUpright({ name, credit = '' }: BoardSeed): boolean {
  return Math.max(name.length, credit.length) <= MAX_UPRIGHT_TEXT_LENGTH
}

export function SeedPresets({
  seeds,
  capacity,
}: Readonly<{ seeds: readonly BoardSeed[]; capacity: number }>) {
  const free = Array.from(
    { length: Math.max(0, capacity - seeds.length) },
    (_, index) => seeds.length + index + 1,
  )

  return (
    <div
      className="presets"
      data-sideways={!seeds.every(fitsUpright) || undefined}
      style={{ '--free': Math.max(1, free.length) } as CSSProperties}
    >
      {seeds.length > 0 ? (
        <ul className="preset-picks">
          {seeds.map((seed, index) => (
            <li
              key={seed.id}
              className="preset animate-chip-in"
              style={{ '--seed': seedInk(index) } as CSSProperties}
            >
              <span className="preset-art">{seed.visual}</span>
              <div className="preset-name">
                <p className="preset-title">
                  <SeedName seed={seed} />
                </p>
                {seed.credit ? (
                  <p className="type-caption mt-0.5 font-medium">{seed.credit}</p>
                ) : null}
              </div>
              <EjectButton
                label={seed.removeLabel}
                onClick={seed.onRemove}
                className="preset-eject"
              />
            </li>
          ))}
        </ul>
      ) : null}
      {free.map((position) => (
        <span key={position} aria-hidden className="preset-slot">
          {position}
        </span>
      ))}
    </div>
  )
}
