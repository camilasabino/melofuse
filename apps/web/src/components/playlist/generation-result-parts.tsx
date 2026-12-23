import type { PlaylistKind } from '@melofuse/contracts'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { cn } from '@/lib/utils'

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
    <p className={cn(
        'text-support leading-relaxed',
        isShortFill ? 'notice p-4 ps-6 text-warning' : 'text-ink-secondary',
      )}>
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
      className="w-full sm:w-auto"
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
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <CreateAnotherButton onClick={onCreateAnother} />
      {onAdjust ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full sm:w-auto"
          onClick={onAdjust}
        >
          <SlidersHorizontal aria-hidden className="size-3.5" />
          {t('create.adjustAndRecreate')}
        </Button>
      ) : null}
    </div>
  )
}
