import { useId, type CSSProperties } from 'react'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { EjectButton } from '@/components/playlist/eject-button'
import { SeedName } from '@/components/playlist/seed-name'
import { seedInk } from '@/components/playlist/song-ink'
import { FaderMarks, FaderSlot } from '@/components/ui/fader'
import { clampToRange, RangeInput } from '@/components/ui/range-input'

const MAX_UPRIGHT_CHANNELS = 5
const MAX_MARK_INTERVALS = 5
const MARK_STEPS = [1, 2, 3, 4, 5, 10] as const
const MAX_SEGMENTS = 12
const SEGMENT_SIZES = [1, 2, 5] as const

/* Both limits plus round counts, leaving out one that would crowd the top limit. */
function faderMarks(max: number) {
  const step = MARK_STEPS.find((size) => max / size <= MAX_MARK_INTERVALS) ?? 10
  const rounds = Array.from(
    { length: Math.floor(max / step) },
    (_, index) => (index + 1) * step,
  ).filter((mark) => mark > 1 && max - mark > step / 2)

  return [1, ...rounds, max]
}

function songsPerSegment(max: number) {
  return SEGMENT_SIZES.find((size) => max / size <= MAX_SEGMENTS) ?? 5
}

type MixerFader = Readonly<{
  id: string
  label: string
  hint: string
  max: number
  value: number
  valueText: string
  adjustment: string | null
  onChange: (value: number) => void
  onBlur: () => void
}>

export function Mixer({
  seeds,
  capacity,
  emptyHint,
  fader,
}: Readonly<{
  seeds: readonly BoardSeed[]
  capacity: number
  emptyHint?: string
  fader: MixerFader
}>) {
  const hintId = useId()
  const isEmpty = seeds.length === 0
  const songs = clampToRange(fader.value, 1, fader.max)

  return (
    <div className="space-y-2">
      <div
        className="mixer"
        data-empty={isEmpty || undefined}
        data-full={seeds.length === MAX_UPRIGHT_CHANNELS || undefined}
        data-sideways={seeds.length > MAX_UPRIGHT_CHANNELS || undefined}
        style={
          {
            '--channels': seeds.length,
            '--slots': capacity - seeds.length,
            '--songs': songs,
            '--songs-max': fader.max,
            '--segment-songs': songsPerSegment(fader.max),
          } as CSSProperties
        }
      >
        {isEmpty ? (
          emptyHint && <p className="mixer-hint">{emptyHint}</p>
        ) : (
          <ul className="mixer-channels">
            {seeds.map((seed, index) => (
              <li
                key={seed.id}
                className="mixer-channel animate-chip-in"
                style={{ '--seed': seedInk(index) } as CSSProperties}
              >
                <span className="mixer-art">{seed.visual}</span>
                <span className="mixer-name">
                  <SeedName seed={seed} />
                </span>
                <span aria-hidden className="mixer-level" />
                <EjectButton
                  label={seed.removeLabel}
                  onClick={seed.onRemove}
                  className="mixer-eject"
                />
              </li>
            ))}
          </ul>
        )}
        <div aria-hidden className="mixer-slots" />
        <span aria-hidden className="mixer-line" />
        <output htmlFor={fader.id} aria-live="off" className="mixer-value">
          {fader.valueText}
        </output>
        <div className="mixer-throw">
          <FaderSlot min={1} max={fader.max} value={songs}>
            <RangeInput
              id={fader.id}
              min={1}
              max={fader.max}
              value={fader.value}
              valueText={fader.valueText}
              describedBy={hintId}
              onChange={fader.onChange}
              onBlur={fader.onBlur}
              className="fader-input"
            />
          </FaderSlot>
          <FaderMarks
            marks={faderMarks(fader.max)}
            scale={{ min: 1, max: fader.max }}
          />
        </div>
      </div>
      <p className="flex flex-wrap gap-x-2.5">
        <label htmlFor={fader.id} className="type-label text-ink">
          {fader.label}
        </label>
        <span id={hintId} className="type-caption text-ink-secondary">
          {fader.hint}
        </span>
      </p>
      {fader.adjustment ? (
        <p role="status" aria-live="polite" className="sr-only">
          {fader.adjustment}
        </p>
      ) : null}
    </div>
  )
}
