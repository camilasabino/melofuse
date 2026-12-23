import { useEffect, useId, useRef, useState } from 'react'
import { Check, Clock, Copy } from 'lucide-react'
import { PreviewExpiry } from '@/components/playlist/preview-expiry'
import { PreviewRecipe } from '@/components/playlist/preview-recipe'
import { PreviewStage } from '@/components/playlist/preview-stage'
import { StatusBadge } from '@/components/ui/feedback'
import type { SpotifyPreviewPlaylistDto } from '@melofuse/contracts'
import { ProviderCredits } from '@/components/brand/provider-credits'
import {
  FillStatusMessages,
  NextStepActions,
  ResultFlowActions,
} from '@/components/playlist/generation-result-parts'
import { resultMeta } from '@/components/playlist/generation-result-helpers'
import {
  CuratedTracks,
  type TrackEditing,
} from '@/components/playlist/curated-tracks'
import { PlaylistPreview } from '@/components/playlist/playlist-preview'
import {
  UNCURATED,
  curatedTracks,
  curationKeeping,
  curationKey,
} from '@/components/playlist/track-curation'
import { PlaylistTitleField } from '@/components/spotify-destination/playlist-title-field'
import { SpotifyDestinationOutcome } from '@/components/spotify-destination/spotify-destination-outcome'
import {
  destinationCardClassName,
  SpotifySavePanel,
} from '@/components/spotify-destination/spotify-save-panel'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { SpotifyPreviewActions } from '@/hooks/use-playlist-run'
import { useIsWaiting } from '@/hooks/use-retry-wait'
import { useGenerationFill } from '@/hooks/use-generation-feedback'
import { useT } from '@/i18n/use-t'
import type { MessageKey } from '@/i18n/messages'
import { formatWaitLabel, getApiErrorMessage } from '@/lib/api-error'
import { interruptionRetryAt } from '@/lib/spotify-preview-interruption'
import { readPersistToLibraryPreference } from '@/lib/persist-to-library-preference'
import { LASTFM_URL } from '@/lib/lastfm'
import type { SpotifyGenerationOutcome } from '@/lib/playlist-generation'
import {
  isSaveInFlight,
  isUnsavedSave,
  isValidTitle,
  type SpotifySession,
} from '@/stores/playlist-run-store'
import { toSpotifyUrl } from '@/lib/utils'

function CoverToggle({
  id,
  checked,
  onCheckedChange,
  hint,
  disabled = false,
}: Readonly<{
  id: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  hint: string
  disabled?: boolean
}>) {
  const t = useT()
  const hintId = `${id}-hint`
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <Label htmlFor={id}>{t('create.generateCover')}</Label>
        <p id={hintId} className="type-caption mt-1 text-ink-muted">
          {hint}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={hintId}
      />
    </div>
  )
}

const COVER_HINT_KEYS = {
  artist_mix: 'create.coverHintArtists',
  genre_mix: 'create.coverHintGenres',
  discover_artist: 'discover.coverHintArtist',
  discover_track: 'discover.coverHintTrack',
} as const satisfies Record<
  SpotifyPreviewPlaylistDto['generation']['kind'],
  MessageKey
>

export type SpotifyPreviewResultProps = Readonly<{
  titleId: string
  outcome: SpotifyGenerationOutcome
  session: SpotifySession
  actions: SpotifyPreviewActions
  editing: TrackEditing | null
  requestedTrackCount: number
  focusOnArrival: boolean
  copied: boolean
  onCopy: (url: string) => void
  onGenerateAgain: () => void
  onAdjust: () => void
  onCreateAnother: () => void
}>

function expiredMessage(
  save: Extract<SpotifySession['save'], { phase: 'expired' }>,
  t: ReturnType<typeof useT>,
): string {
  if (save.mayHaveSaved) {
    return t('spotifyPreview.unavailableMaybeSaved')
  }
  return save.lostEarly ? t('spotifyPreview.lost') : t('spotifyPreview.expired')
}

function sessionAnnouncement(
  session: SpotifySession,
  playlist: SpotifyPreviewPlaylistDto | null,
  meta: string,
  t: ReturnType<typeof useT>,
): string {
  const { save } = session
  switch (save.phase) {
    case 'idle':
    case 'failed':
      return `${t('spotifyPreview.readyAnnouncement')}: ${session.title || (playlist?.name ?? '')}. ${meta}`
    case 'saving':
      return t('ai.destination.saving')
    case 'reconciling':
      return save.exhausted
        ? t('spotifyPreview.confirmingPaused')
        : t('spotifyPreview.confirming')
    case 'expired':
      return expiredMessage(save, t)
    case 'settled':
      return save.destination.status === 'published'
        ? t('ai.destination.saved')
        : t('ai.destination.incompleteTitle')
  }
}

function CopyLinkButton({
  url,
  copied,
  onCopy,
}: Readonly<{ url: string; copied: boolean; onCopy: (url: string) => void }>) {
  const t = useT()
  return (
    <Button type="button" variant="secondary" onClick={() => onCopy(url)}>
      {copied ? (
        <Check aria-hidden className="size-4" />
      ) : (
        <Copy aria-hidden className="size-4" />
      )}
      {copied ? t('create.copied') : t('create.copyLink')}
    </Button>
  )
}

function ConfirmingStatus({
  exhausted,
  onCheckStatus,
}: Readonly<{ exhausted: boolean; onCheckStatus: () => void }>) {
  const t = useT()
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className={destinationCardClassName}>
      <h3 id={headingId} className="type-heading text-ink">
        {t('ai.destination.spotifyTitle')}
      </h3>
      <p className="text-support leading-relaxed text-ink-secondary">
        {exhausted
          ? t('spotifyPreview.confirmingPaused')
          : t('spotifyPreview.confirming')}
      </p>
      {exhausted ? (
        <Button type="button" variant="secondary" onClick={onCheckStatus}>
          {t('spotifyPreview.checkStatus')}
        </Button>
      ) : (
        <Button type="button" loading disabled>
          {t('spotifyPreview.confirmingShort')}
        </Button>
      )}
    </section>
  )
}

function destinationEditing(
  playlist: SpotifyPreviewPlaylistDto | null,
  save: SpotifySession['save'],
  editing: TrackEditing | null,
): TrackEditing | null {
  if (!playlist || save.phase !== 'settled') {
    return editing
  }
  const curation = curationKeeping(playlist.tracks, save.destination.positions)
  return {
    curation,
    canEdit: false,
    savedWithAnotherSelection:
      editing !== null && curationKey(editing.curation) !== curationKey(curation),
    onChange: () => undefined,
  }
}

function PreviewTracks({
  playlist,
  editing,
  spotifyId = null,
  spotifyUrl = null,
}: Readonly<{
  playlist: SpotifyPreviewPlaylistDto | null
  editing: TrackEditing | null
  spotifyId?: string | null
  spotifyUrl?: string | null
}>) {
  if (!playlist) {
    return null
  }

  return (
    <CuratedTracks tracks={playlist.tracks} editing={editing}>
      {({ tracks, rowAction, resultKey }) => (
        <PlaylistPreview
          mode="full"
          tracks={tracks}
          spotifyId={spotifyId}
          spotifyUrl={spotifyUrl}
          rowAction={rowAction}
          resultKey={resultKey}
        />
      )}
    </CuratedTracks>
  )
}

export function SpotifyPreviewResult({
  titleId,
  outcome,
  session,
  actions,
  editing: localEditing,
  requestedTrackCount,
  focusOnArrival,
  copied,
  onCopy,
  onGenerateAgain,
  onAdjust,
  onCreateAnother,
}: SpotifyPreviewResultProps) {
  const t = useT()
  const coverToggleId = useId()
  const interruptionNoticeId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const arrivalFocus = useRef(focusOnArrival)
  const [saveRequested, setSaveRequested] = useState(false)
  const [reviewedPreviewId, setReviewedPreviewId] = useState<string | null>(null)
  const { playlist, interruption, previewId } = outcome.preview
  const retryAt = interruptionRetryAt(interruption)
  const waitingForSpotify = useIsWaiting(retryAt)
  const waitLabel = waitingForSpotify && retryAt
    ? formatWaitLabel(t, Math.ceil((retryAt - Date.now()) / 1_000))
    : null
  const interruptionWait = waitLabel && interruption?.retryAfterSource
    ? t(
        interruption.retryAfterSource === 'spotify'
          ? 'spotifyPreview.interrupted.spotifyWait'
          : 'spotifyPreview.interrupted.estimatedWait',
        { wait: waitLabel },
      )
    : null
  const { save } = session
  const editing = destinationEditing(playlist, save, localEditing)
  const trackCount = playlist?.tracks.length ?? 0
  const { isNearCompleteFill, isShortFill } = useGenerationFill(
    trackCount,
    requestedTrackCount,
  )
  const inFlight = isSaveInFlight(save)
  const isUnsaved = isUnsavedSave(save)
  const keptTracks = curatedTracks(
    playlist?.tracks ?? [],
    editing?.curation ?? UNCURATED,
  ).map(({ track }) => track)
  const meta = resultMeta(keptTracks, t)
  const settledUrl =
    save.phase === 'settled' ? toSpotifyUrl(save.destination.spotifyUrl) : null

  useEffect(() => {
    if (arrivalFocus.current && isUnsaved) {
      arrivalFocus.current = false
      headingRef.current?.focus()
    }
  }, [isUnsaved])

  function requestSave(): void {
    if (interruption) {
      setReviewedPreviewId(previewId)
    } else {
      setSaveRequested(true)
      actions.save()
    }
  }

  function confirmInterruptedSave(): void {
    setReviewedPreviewId(null)
    setSaveRequested(true)
    actions.save({ previewId, trackCount: keptTracks.length })
  }

  function requestStatusCheck(): void {
    setSaveRequested(true)
    actions.checkStatus()
  }

  const announcement = sessionAnnouncement(session, playlist, meta, t)
  const interruptedStatus = interruption && isUnsaved
  const saveRetryAt = save.phase === 'failed'
    ? Math.max(retryAt ?? 0, save.retryAt ?? 0) || null
    : retryAt
  const confirmCount = { count: keptTracks.length }
  const singular = keptTracks.length === 1

  const published =
    save.phase === 'settled' && save.destination.status === 'published'
      ? save.destination
      : null
  const readOnlyEditing =
    save.phase === 'expired' && editing
      ? { ...editing, canEdit: false }
      : editing
  const music = (
    <>
      <PreviewTracks
        playlist={playlist}
        editing={readOnlyEditing}
        spotifyId={published?.spotifyId}
        spotifyUrl={published?.spotifyUrl}
      />
      <ProviderCredits spotify lastFmHref={LASTFM_URL} />
    </>
  )

  if (save.phase === 'expired') {
    const notice = (
      <div className="space-y-4">
        <h2
          id={titleId}
          ref={headingRef}
          tabIndex={-1}
          className="type-heading text-ink outline-none"
        >
          {save.mayHaveSaved || save.lostEarly
            ? t('spotifyPreview.unavailableTitle')
            : t('spotifyPreview.expiredTitle')}
        </h2>
        <p role="status" className="text-support leading-relaxed text-ink-secondary">
          {expiredMessage(save, t)}
        </p>
      </div>
    )
    const recovery = (
      <>
        <Button type="button" onClick={onGenerateAgain}>
          {t('spotifyPreview.generateAgain')}
        </Button>
        <NextStepActions
          onAdjust={onAdjust}
          onCreateAnother={onCreateAnother}
        />
      </>
    )

    if (!playlist) {
      return (
        <div className="space-y-4">
          <output className="sr-only">{announcement}</output>
          {notice}
          {recovery}
        </div>
      )
    }

    // Same tree position as the live preview, so the player is not recreated.
    return (
      <>
        <output className="sr-only">{announcement}</output>
        <PreviewStage identity={notice} actions={recovery} music={music} />
      </>
    )
  }

  return (
    <>
      {interruptedStatus ? null : <output className="sr-only">{announcement}</output>}
      <PreviewStage
        identity={
          <div className="space-y-5">
            {isUnsaved ? (
              <StatusBadge tone="accent" icon={Clock}>
                {t('spotifyPreview.eyebrow')}
              </StatusBadge>
            ) : null}
            <PlaylistTitleField
              titleId={titleId}
              title={session.title}
              suggestedTitle={playlist?.name ?? ''}
              onTitleChange={(next) =>
                actions.setTitle(next ?? playlist?.name ?? '')
              }
              isLocked={!isUnsaved}
              headingRef={headingRef}
              headingDescriptionId={interruptedStatus ? interruptionNoticeId : undefined}
            >
              <div>
                <p className="text-support text-ink-secondary">{meta}</p>
                {interruptedStatus ? (
                  <div
                    id={interruptionNoticeId}
                    role="status"
                    className="mt-2 space-y-1 text-support leading-relaxed text-ink-secondary"
                  >
                    <p className="font-semibold text-ink">{t('spotifyPreview.interrupted.title')}</p>
                    <p>
                      {t(interruption.cause === 'cooldown'
                        ? 'spotifyPreview.interrupted.cooldown'
                        : 'spotifyPreview.interrupted.rateLimit', {
                        count: interruption.deliveredTrackCount,
                        requested: interruption.requestedTrackCount,
                      })}
                    </p>
                    {interruptionWait ? <p>{interruptionWait}</p> : null}
                  </div>
                ) : isUnsaved && playlist ? (
                  <FillStatusMessages
                    kind={playlist.generation.kind}
                    trackCount={trackCount}
                    requestedTrackCount={requestedTrackCount}
                    isNearCompleteFill={isNearCompleteFill}
                    isShortFill={isShortFill}
                  />
                ) : null}
              </div>
            </PlaylistTitleField>
            {session.generationError ? (
              <p role="alert" className="text-support leading-relaxed text-danger">
                {interruption
                  ? getApiErrorMessage(session.generationError, t, 'spotifyPreview.regenerationFailed')
                  : t('spotifyPreview.regenerationFailed')}
              </p>
            ) : null}
            {playlist ? (
              <PreviewRecipe
                generation={playlist.generation}
                playlistSeeds={playlist.seeds}
              />
            ) : null}
          </div>
        }
        actions={
          <>
            {isUnsaved ? (
              <PreviewExpiry expiresAt={outcome.preview.expiresAt} />
            ) : null}
            {isUnsaved || save.phase === 'saving' ? (
              <SpotifySavePanel
                isBusy={save.phase === 'saving'}
                failure={save.phase === 'failed' ? { error: save.error } : null}
                persistToLibrary={readPersistToLibraryPreference()}
                retryAt={saveRetryAt}
                disabledReason={
                  isValidTitle(session.title)
                    ? null
                    : t('spotifyPreview.titleRequired')
                }
                onSave={requestSave}
              >
                {playlist ? (
                  <CoverToggle
                    id={coverToggleId}
                    checked={session.coverOption}
                    onCheckedChange={actions.setCoverOption}
                    hint={t(COVER_HINT_KEYS[playlist.generation.kind])}
                    disabled={save.phase === 'saving'}
                  />
                ) : null}
              </SpotifySavePanel>
            ) : null}
            {save.phase === 'reconciling' ? (
              <ConfirmingStatus
                exhausted={save.exhausted}
                onCheckStatus={requestStatusCheck}
              />
            ) : null}
            {save.phase === 'settled' ? (
              <SpotifyDestinationOutcome
                destination={save.destination}
                focusOnSettle={saveRequested}
              >
                {settledUrl ? (
                  <CopyLinkButton
                    url={settledUrl}
                    copied={copied}
                    onCopy={onCopy}
                  />
                ) : null}
              </SpotifyDestinationOutcome>
            ) : null}
            {save.phase === 'settled' && session.coverRenderFailed ? (
              <p role="status" className="text-support text-danger">
                {t('create.coverFailed')}
              </p>
            ) : null}
            {interruptedStatus ? (
              <Button
                type="button"
                variant="secondary"
                disabled={waitingForSpotify}
                onClick={onGenerateAgain}
              >
                {t('spotifyPreview.generateAgain')}
              </Button>
            ) : null}
            {inFlight ? null : (
              <ResultFlowActions
                onCreateAnother={onCreateAnother}
                onAdjust={onAdjust}
              />
            )}
          </>
        }
        music={music}
      />
      {interruption && isUnsaved ? (
        <ConfirmDialog
          open={reviewedPreviewId === previewId}
          title={t(singular ? 'spotifyPreview.interrupted.saveTitleOne' : 'spotifyPreview.interrupted.saveTitle', confirmCount)}
          description={t(singular ? 'spotifyPreview.interrupted.saveBodyOne' : 'spotifyPreview.interrupted.saveBody', confirmCount)}
          confirmLabel={t(singular ? 'spotifyPreview.interrupted.saveConfirmOne' : 'spotifyPreview.interrupted.saveConfirm', confirmCount)}
          cancelLabel={t('spotifyPreview.interrupted.keepReviewing')}
          preferCancelFocus
          onConfirm={confirmInterruptedSave}
          onCancel={() => setReviewedPreviewId(null)}
        />
      ) : null}
    </>
  )
}
