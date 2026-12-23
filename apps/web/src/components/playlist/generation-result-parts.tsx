import type { PlaylistKind } from '@melofuse/contracts'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'

export function FillStatusMessages({
  kind,
  trackCount,
  requestedTrackCount,
  isNearCompleteFill,
  isShortFill,
}: Readonly<{
  kind: PlaylistKind
  trackCount: number
  requestedTrackCount: number
  isNearCompleteFill: boolean
  isShortFill: boolean
}>) {
  const t = useT()
  if (!isNearCompleteFill && !isShortFill) {
    return null
  }

  const count = t('create.partialTracks', {
    count: trackCount,
    requested: requestedTrackCount,
  })
  const guidanceKey = kind === 'discover_artist' || kind === 'discover_track'
    ? 'discover.partialTracksHint'
    : 'create.partialTracksHint'

  return (
    <p className={isShortFill ? 'mt-2 text-support text-warning' : 'mt-2 text-support text-ink-secondary'}>
      {isShortFill ? `${count} ${t(guidanceKey)}` : count}
    </p>
  )
}

export function CreateAnotherButton({
  onClick,
}: Readonly<{
  onClick: () => void
}>) {
  const t = useT()
  return (
    <Button
      type="button"
      variant="secondary"
      className="w-full border-control bg-panel shadow-panel hover:border-control-hover hover:bg-hover-strong"
      onClick={onClick}
    >
      <Plus aria-hidden className="size-4" strokeWidth={2.25} />
      {t('create.createAnother')}
    </Button>
  )
}

export function ResultFlowActions({
  onCreateAnother,
  onAdjust,
}: Readonly<{
  onCreateAnother: () => void
  onAdjust?: () => void
}>) {
  const t = useT()
  return (
    <div className="space-y-3 border-t border-divider pt-4">
      <CreateAnotherButton onClick={onCreateAnother} />
      {onAdjust ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full justify-center"
          onClick={onAdjust}
        >
          <SlidersHorizontal aria-hidden className="size-3.5" />
          {t('create.adjustAndRecreate')}
        </Button>
      ) : null}
    </div>
  )
}

export function NextStepActions({
  onAdjust,
  onCreateAnother,
}: Readonly<{
  onAdjust: () => void
  onCreateAnother?: () => void
}>) {
  const t = useT()

  if (onCreateAnother) {
    return (
      <ResultFlowActions
        onCreateAnother={onCreateAnother}
        onAdjust={onAdjust}
      />
    )
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={onAdjust}>
      <SlidersHorizontal aria-hidden className="size-3.5" />
      {t('create.adjustAndRecreate')}
    </Button>
  )
}
