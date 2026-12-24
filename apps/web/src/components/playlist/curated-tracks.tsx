import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Check, ListX, RotateCcw, Undo2, X } from 'lucide-react'
import type { TrackDto, TrackOccurrence } from '@melofuse/contracts'
import { useDiscoverFromResult } from '@/components/playlist/discover-from-result-context'
import { TrackDiscoverMenu } from '@/components/playlist/track-discover-menu'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { formatSongCount } from '@/lib/song-count'
import { cn, focusRing, formatCreditedArtists } from '@/lib/utils'
import {
  UNCURATED,
  canRemoveTrack,
  curatedTracks,
  lastRemovedTrack,
  removeTrack,
  resultKeyOf,
  undoRemoval,
  type TrackCuration,
} from './track-curation'
import { firstOfSideB } from './track-sides'

export type TrackEditing = Readonly<{
  curation: TrackCuration
  canEdit: boolean
  savedWithAnotherSelection?: boolean
  onChange: (curation: TrackCuration) => void
}>

export type TrackRowAction = (track: TrackDto) => ReactNode

export type CuratedTrackView = Readonly<{
  tracks: TrackDto[]
  sideB: TrackDto | null
  rowAction?: TrackRowAction
  toolbar: ReactNode
  resultKey: string
}>

const REMOVE_BUTTON_SELECTOR = '[data-track-remove]'

function TrackRemoveButton({
  track,
  isLastTrack,
  lastTrackHintId,
  onRemove,
}: Readonly<{
  track: TrackDto
  isLastTrack: boolean
  lastTrackHintId: string
  onRemove: () => void
}>) {
  const t = useT()
  return (
    <button
      type="button"
      data-track-remove=""
      aria-label={t('curation.removeTrack', {
        track: track.name,
        artists: formatCreditedArtists(track),
      })}
      aria-disabled={isLastTrack || undefined}
      aria-describedby={isLastTrack ? lastTrackHintId : undefined}
      title={isLastTrack ? t('curation.lastTrack') : undefined}
      onClick={(event) => {
        event.stopPropagation()
        if (!isLastTrack) {
          onRemove()
        }
      }}
      className={cn(
        'me-1 inline-flex size-10 shrink-0 items-center justify-center rounded-control text-ink-secondary transition-colors sm:size-9',
        isLastTrack
          ? 'cursor-not-allowed opacity-40'
          : 'hover:bg-danger-soft hover:text-danger',
        focusRing,
      )}
    >
      <X aria-hidden className="size-4" />
    </button>
  )
}

// The next song can be on the side that is not showing, where nothing takes focus.
function focusNearest(buttons: readonly HTMLButtonElement[]): boolean {
  return buttons.toReversed().some((button) => {
    button.focus()
    return document.activeElement === button
  })
}

export function CuratedTracks({
  tracks,
  editing,
  children,
}: Readonly<{
  tracks: readonly TrackDto[]
  editing: TrackEditing | null
  children: (view: CuratedTrackView) => ReactNode
}>) {
  const t = useT()
  const discover = useDiscoverFromResult()
  const lastTrackHintId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const undoRef = useRef<HTMLButtonElement>(null)
  const editToggleRef = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef<number | 'undo' | 'toggle' | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const curation = editing?.curation ?? UNCURATED
  const canEdit = editing?.canEdit ?? false
  const isEditMode = isEditing && canEdit
  const curated = useMemo(() => curatedTracks(tracks, curation), [tracks, curation])
  const occurrences = useMemo(
    () => new Map(curated.map(({ track, occurrence }) => [track, occurrence])),
    [curated],
  )
  const isLastTrack = !canRemoveTrack(tracks, curation)
  const removedCount = curation.removed.length
  const lastRemoved = lastRemovedTrack(tracks, curation)
  const resultKey = useMemo(() => resultKeyOf(tracks), [tracks])

  useEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    if (target === null) {
      return
    }
    if (target === 'undo') {
      undoRef.current?.focus()
      return
    }
    if (target === 'toggle') {
      editToggleRef.current?.focus()
      return
    }
    const buttons =
      containerRef.current?.querySelectorAll<HTMLButtonElement>(REMOVE_BUTTON_SELECTOR) ?? []
    if (!focusNearest(Array.from(buttons).slice(0, target + 1))) {
      undoRef.current?.focus()
    }
  }, [curation, isEditMode])

  function change(next: TrackCuration, message: string) {
    if (!editing || next === curation) {
      return
    }
    editing.onChange(next)
    setAnnouncement(message)
  }

  function remove(track: TrackDto, occurrence: TrackOccurrence) {
    const next = removeTrack(tracks, curation, occurrence)
    pendingFocus.current = curated.findIndex((entry) => entry.track === track)
    change(
      next,
      t('curation.removedAnnouncement', {
        track: track.name,
        songs: formatSongCount(curated.length - 1, t),
      }),
    )
  }

  function undo() {
    if (!lastRemoved) {
      return
    }
    pendingFocus.current = removedCount > 1 ? 'undo' : 'toggle'
    change(undoRemoval(curation), t('curation.undoneAnnouncement', { track: lastRemoved.name }))
  }

  function restoreAll() {
    pendingFocus.current = 'toggle'
    change(UNCURATED, t('curation.restoredAnnouncement'))
  }

  function removeAction(track: TrackDto) {
    const occurrence = occurrences.get(track)
    return occurrence ? (
      <TrackRemoveButton
        track={track}
        isLastTrack={isLastTrack}
        lastTrackHintId={lastTrackHintId}
        onRemove={() => remove(track, occurrence)}
      />
    ) : null
  }

  let rowAction: TrackRowAction | undefined
  if (isEditMode) {
    rowAction = removeAction
  } else if (discover) {
    rowAction = (track) => <TrackDiscoverMenu track={track} discover={discover} />
  }

  const removedLabel =
    removedCount > 0
      ? t(removedCount === 1 ? 'curation.removedOne' : 'curation.removedMany', {
          count: removedCount,
        })
      : null
  const savedWithAnotherSelection = editing?.savedWithAnotherSelection ?? false

  const toolbar =
    canEdit || savedWithAnotherSelection ? (
      <div className="space-y-1">
        {canEdit ? (
          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            {removedLabel ? (
              <p className="me-auto text-support text-ink-secondary">{removedLabel}</p>
            ) : null}
            <div className="flex flex-wrap items-center gap-1.5">
              {lastRemoved ? (
                <>
                  <Button
                    ref={undoRef}
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={t('curation.undoLabel', { track: lastRemoved.name })}
                    onClick={undo}
                  >
                    <Undo2 aria-hidden className="size-3.5" />
                    {t('curation.undo')}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={restoreAll}>
                    <RotateCcw aria-hidden className="size-3.5" />
                    {t('curation.restoreAll')}
                  </Button>
                </>
              ) : null}
              <Button
                ref={editToggleRef}
                type="button"
                size="sm"
                variant={isEditMode ? 'secondary' : 'ghost'}
                aria-pressed={isEditMode}
                onClick={() => setIsEditing((value) => !value)}
              >
                {isEditMode ? (
                  <Check aria-hidden className="size-3.5" />
                ) : (
                  <ListX aria-hidden className="size-3.5" />
                )}
                {isEditMode ? t('curation.done') : t('curation.edit')}
              </Button>
            </div>
          </div>
        ) : null}
        {savedWithAnotherSelection ? (
          <p role="alert" className="py-1.5 text-support leading-relaxed text-ink-secondary">
            {t('curation.savedWithAnotherSelection')}
          </p>
        ) : null}
        {isEditMode && isLastTrack ? (
          <p id={lastTrackHintId} className="pb-1.5 text-fine text-ink-secondary">
            {t('curation.lastTrack')}
          </p>
        ) : null}
      </div>
    ) : null

  return (
    <div ref={containerRef} className="contents">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <Fragment key={resultKey}>
        {children({
          tracks: curated.map(({ track }) => track),
          sideB: firstOfSideB(tracks.length, curated),
          rowAction,
          toolbar,
          resultKey,
        })}
      </Fragment>
    </div>
  )
}
