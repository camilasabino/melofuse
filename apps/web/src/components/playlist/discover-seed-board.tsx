import type { Ref } from 'react'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { SeedPresets } from '@/components/playlist/seed-presets'
import { SelectionBar } from '@/components/playlist/selection-bar'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

export function DiscoverSeedBoard({
  seeds,
  capacity,
  selectionLabel,
  limitNote,
  blendNote,
  groupRef,
  onClear,
}: Readonly<{
  seeds: readonly BoardSeed[]
  capacity: number
  selectionLabel: string
  limitNote: string
  blendNote: string
  groupRef?: Ref<HTMLDivElement>
  onClear: () => void
}>) {
  const t = useT()
  const isEmpty = seeds.length === 0
  const presets = <SeedPresets seeds={seeds} capacity={capacity} />

  return (
    <div className="space-y-1">
      {isEmpty ? (
        presets
      ) : (
        <div
          ref={groupRef}
          role="group"
          tabIndex={-1}
          aria-label={selectionLabel}
          className={cn('rounded-key', focusRing)}
        >
          {presets}
        </div>
      )}
      <SelectionBar count={seeds.length} max={capacity} onClear={onClear} fromSpotify />
      {isEmpty ? <p className="type-caption text-ink-secondary">{t('recipe.emptySeed')}</p> : null}
      {seeds.length > 1 ? (
        <p className="type-caption text-ink-secondary">{blendNote}</p>
      ) : null}
      {seeds.length >= capacity ? (
        <p className="type-caption text-ink-secondary">{limitNote}</p>
      ) : null}
    </div>
  )
}
