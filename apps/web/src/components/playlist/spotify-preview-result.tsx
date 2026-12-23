import { useEffect, useId, useRef, useState } from 'react'
import type { CassetteLabel } from '@/components/brand/cassette'
import { CassetteTitle, FuselistCassette } from '@/components/playlist/fuselist-cassette'
import { FuselistStatus } from '@/components/playlist/fuselist-status'
import { PreviewExpiry } from '@/components/playlist/preview-expiry'
import { PreviewRecipe } from '@/components/playlist/preview-recipe'
import { PreviewStage } from '@/components/playlist/preview-stage'
import type { SpotifyPreviewPlaylistDto } from '@melofuse/contracts'
import { ProviderCredits } from '@/components/brand/provider-credits'
import {
  FillStatusMessages,
  ResultFlowActions,
} from '@/components/playlist/generation-result-parts'
import { resultMeta } from '@/components/playlist/generation-result-helpers'
import {
  CuratedTracks,
  type TrackEditing,
} from '@/components/playlist/curated-tracks'
import { PlaylistPreview } from '@/components/playlist/playlist-preview'
import { songInkFor } from '@/components/playlist/song-ink'
import {
  ConfirmingStatus,
  CopyLinkButton,
  CoverToggle,
} from '@/components/playlist/spotify-preview-parts'
import {
  UNCURATED,
  curatedTracks,
  curationKeeping,
  curationKey,
  resultKeyOf,
} from '@/components/playlist/track-curation'
import { PlaylistTitleField } from '@/components/spotify-destination/playlist-title-field'
import { SpotifyDestinationOutcome } from '@/components/spotify-destination/spotify-destination-outcome'
import { SpotifySavePanel } from '@/components/spotify-destination/spotify-save-panel'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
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

const COVER_HINT_KEYS = {
  artist_mix: 'create.coverHintArtists',
  genre_mix: 'create.coverHintGenres',
  discover_artist: 'discover.coverHintArtist',
  discover_track: 'discover.coverHintTrack',
} as const satisfies Record<
  SpotifyPreviewPlaylistDto['generation']['kind'],
  MessageKey
>

const WAY_LABELS = {
  artist_mix: 'mix',
  genre_mix: 'mix',
  discover_artist: 'discover',
  discover_track: 'discover',
} as const satisfies Record<
  SpotifyPreviewPlaylistDto['generation']['kind'],
  CassetteLabel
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
      {({ tracks, sideB, rowAction, toolbar, resultKey }) => (
        <PlaylistPreview
          mode="full"
          tracks={tracks}
          sideB={sideB}
          toolbar={toolbar}
          songInk={songInkFor(playlist.seeds)}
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
  const cassette = {
    label: published && playlist ? WAY_LABELS[playlist.generation.kind] : 'raw',
    tracks: keptTracks,
    resultKey: resultKeyOf(playlist?.tracks ?? []),
  } as const
  const music = (
    <PreviewTracks
      playlist={playlist}
      editing={readOnlyEditing}
      spotifyId={published?.spotifyId}
      spotifyUrl={published?.spotifyUrl}
    />
  )
  const recipe = playlist ? (
    <PreviewRecipe generation={playlist.generation} playlistSeeds={playlist.seeds} />
  ) : null
  const after = (
    <>
      {inFlight ? null : (
        <ResultFlowActions onCreateAnother={onCreateAnother} onAdjust={onAdjust} />
      )}
      <ProviderCredits spotify lastFmHref={LASTFM_URL} />
    </>
  )

  if (save.phase === 'expired') {
    const notice = (
      <section aria-labelledby={titleId} className="space-y-3 panel-face p-4">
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
        <Button type="button" className="w-full" onClick={onGenerateAgain}>
          {t('spotifyPreview.generateAgain')}
        </Button>
      </section>
    )

    if (!playlist) {
      return (
        <div className="space-y-4">
          <output className="sr-only">{announcement}</output>
          {notice}
          <ResultFlowActions onCreateAnother={onCreateAnother} onAdjust={onAdjust} />
        </div>
      )
    }

    // Same tree position as the live preview, so the player is not recreated.
    return (
      <>
        <output className="sr-only">{announcement}</output>
        <PreviewStage
          hasPlayer
          hasNews
          identity={
            <div className="space-y-3">
              <FuselistCassette {...cassette} label="dead">
                <CassetteTitle>{session.title || playlist.name}</CassetteTitle>
              </FuselistCassette>
              <p className="text-support text-ink-secondary">{meta}</p>
            </div>
          }
          actions={notice}
          music={music}
          recipe={recipe}
          after={after}
        />
      </>
    )
  }

  const interruptionNotice = interruptedStatus ? (
    <div className="notice space-y-3 p-4 ps-6">
      <div
        id={interruptionNoticeId}
        role="status"
        className="space-y-1 text-support leading-relaxed text-ink-secondary"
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
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={waitingForSpotify}
        onClick={onGenerateAgain}
      >
        {t('spotifyPreview.generateAgain')}
      </Button>
    </div>
  ) : null
  const showsFill =
    !interruptedStatus && isUnsaved && playlist !== null && (isNearCompleteFill || isShortFill)
  const notes =
    interruptionNotice || showsFill || session.generationError ? (
      <>
        {interruptionNotice}
        {showsFill ? (
          <FillStatusMessages
            kind={playlist.generation.kind}
            trackCount={trackCount}
            requestedTrackCount={requestedTrackCount}
            isNearCompleteFill={isNearCompleteFill}
            isShortFill={isShortFill}
          />
        ) : null}
        {session.generationError ? (
          <p role="alert" className="notice notice-danger p-4 ps-6 text-support leading-relaxed">
            {interruption
              ? getApiErrorMessage(session.generationError, t, 'spotifyPreview.regenerationFailed')
              : t('spotifyPreview.regenerationFailed')}
          </p>
        ) : null}
      </>
    ) : null

  return (
    <>
      {interruptedStatus ? null : <output className="sr-only">{announcement}</output>}
      <PreviewStage
        hasPlayer={playlist !== null}
        hasNews={save.phase !== 'idle' && save.phase !== 'saving'}
        identity={
          <PlaylistTitleField
            {...cassette}
            titleId={titleId}
            title={session.title}
            suggestedTitle={playlist?.name ?? ''}
            onTitleChange={(next) => actions.setTitle(next ?? playlist?.name ?? '')}
            isLocked={!isUnsaved}
            headingRef={headingRef}
            headingDescriptionId={interruptedStatus ? interruptionNoticeId : undefined}
            status={
              isUnsaved ? (
                <FuselistStatus>{t('spotifyPreview.eyebrow')}</FuselistStatus>
              ) : null
            }
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="text-support text-ink-secondary">{meta}</p>
              {isUnsaved ? (
                <PreviewExpiry expiresAt={outcome.preview.expiresAt} />
              ) : null}
            </div>
          </PlaylistTitleField>
        }
        actions={
          <>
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
          </>
        }
        notes={notes}
        music={music}
        recipe={recipe}
        after={after}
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
