import type {
  GeneratedPlaylistDto,
  PlaylistTransferDto,
} from '@melofuse/contracts'

import { ProviderCredits } from '@/components/brand/provider-credits'
import {
  CuratedTracks,
  type TrackEditing,
} from '@/components/playlist/curated-tracks'
import { GeneratedTrackList } from '@/components/playlist/generated-track-list'
import {
  UNCURATED,
  curatedTracks,
  curationKey,
  keptPositions,
  type TrackCuration,
} from '@/components/playlist/track-curation'
import { PreviewRecipe } from '@/components/playlist/preview-recipe'
import { PreviewStage } from '@/components/playlist/preview-stage'
import { CassetteTitle, FuselistCassette } from '@/components/playlist/fuselist-cassette'
import { FuselistStatus } from '@/components/playlist/fuselist-status'
import { songInkFor } from '@/components/playlist/song-ink'
import { guestArtwork, resultMeta } from '@/components/playlist/generation-result-helpers'
import {
  FillStatusMessages,
  ResultFlowActions,
} from '@/components/playlist/generation-result-parts'
import { SpotifyPreviewResult } from '@/components/playlist/spotify-preview-result'
import { TransferAction } from '@/components/playlist/transfer-action'
import { useGenerationFill } from '@/hooks/use-generation-feedback'
import { useT } from '@/i18n/use-t'
import type { MessageKey } from '@/i18n/messages'
import type { AppMode } from '@/lib/capabilities'
import { LASTFM_URL } from '@/lib/lastfm'

import { GuestCover } from './guest-cover'
import type { PanelContentProps } from './generation-result-panel'

function readyKey(mode: AppMode): MessageKey {
  return mode === 'guest' ? 'create.readyGuest' : 'create.ready'
}

function GuestReadyResult({
  titleId,
  readyLabel,
  playlist,
  editing,
  requestedTrackCount,
  preparedTransfer,
  onTransferPrepared,
  onRegenerate,
  onAdjust,
  onCreateAnother,
}: Readonly<{
  titleId: string
  readyLabel: string
  playlist: GeneratedPlaylistDto
  editing: TrackEditing | null
  requestedTrackCount: number
  preparedTransfer: PlaylistTransferDto | null
  onTransferPrepared?: (transfer: PlaylistTransferDto, preparedFor: TrackCuration) => void
  onRegenerate: () => void
  onAdjust: () => void
  onCreateAnother: () => void
}>) {
  const t = useT()
  const trackCount = playlist.tracks.length
  const curation = editing?.curation ?? UNCURATED
  const keptTracks = curatedTracks(playlist.tracks, curation).map(({ track }) => track)
  const transferPositions = keptPositions(playlist.tracks, curation)
  const { isNearCompleteFill, isShortFill } = useGenerationFill(
    trackCount,
    requestedTrackCount,
  )
  const artwork = guestArtwork(playlist.coverArtwork)

  return (
    <PreviewStage
      hasNews
      identity={
        <div className="space-y-3">
          <FuselistCassette label="raw" tracks={keptTracks}>
            <h2 id={titleId}>
              <CassetteTitle>{playlist.name}</CassetteTitle>
            </h2>
          </FuselistCassette>
          <div className="flex items-start gap-3">
            <GuestCover artwork={artwork} />
            <div className="min-w-0 space-y-1">
              <FuselistStatus>{readyLabel}</FuselistStatus>
              <p className="text-support text-ink-secondary">
                {resultMeta(keptTracks, t)}
              </p>
              {playlist.description ? (
                <p className="break-words text-support text-ink-secondary">
                  {playlist.description}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      }
      actions={
        <>
          <p className="text-support leading-relaxed text-ink-secondary">
            {t('guestResult.temporary')}
          </p>
          {playlist.transfer ? (
            <TransferAction
              key={`${playlist.transfer.token}:${curationKey(curation)}`}
              offer={playlist.transfer}
              trackPositions={
                curation.removed.length > 0 ? transferPositions : undefined
              }
              preparedTransfer={preparedTransfer}
              onPrepared={(transfer) => onTransferPrepared?.(transfer, curation)}
              onRegenerate={onRegenerate}
            />
          ) : null}
        </>
      }
      notes={
        isNearCompleteFill || isShortFill ? (
          <FillStatusMessages
            kind={playlist.generation.kind}
            trackCount={trackCount}
            requestedTrackCount={requestedTrackCount}
            isNearCompleteFill={isNearCompleteFill}
            isShortFill={isShortFill}
          />
        ) : null
      }
      music={
        <CuratedTracks tracks={playlist.tracks} editing={editing}>
          {({ tracks, sideB, rowAction, toolbar }) => (
            <div className="fuselist-songs">
              <GeneratedTrackList
                tracks={tracks}
                sideB={sideB}
                header={toolbar}
                songInk={songInkFor(playlist.seeds)}
                rowAction={rowAction}
              />
            </div>
          )}
        </CuratedTracks>
      }
      recipe={
        <PreviewRecipe
          generation={playlist.generation}
          playlistSeeds={playlist.seeds}
        />
      }
      after={
        <>
          <ResultFlowActions onCreateAnother={onCreateAnother} onAdjust={onAdjust} />
          <ProviderCredits spotify lastFmHref={LASTFM_URL} />
        </>
      }
    />
  )
}

function guestAnnouncementMeta(
  playlist: GeneratedPlaylistDto,
  editing: TrackEditing | null,
  t: ReturnType<typeof useT>,
): string {
  const kept = curatedTracks(playlist.tracks, editing?.curation ?? UNCURATED)
  return resultMeta(
    kept.map(({ track }) => track),
    t,
  )
}

export function ReadyResult({
  titleId,
  result,
  requestedTrackCount,
  preparedTransfer = null,
  onTransferPrepared,
  editing = null,
  spotify = null,
  copied,
  onCopy,
  onRetry,
  onAdjust,
  onCreateAnother,
}: PanelContentProps) {
  const t = useT()
  if (!result) {
    return null
  }

  const spotifyResult = result.mode === 'spotify' ? result : null
  const guestResult = result.mode === 'guest' ? result : null
  const readyLabel = t(readyKey(result.mode))
  const announcement = guestResult
    ? `${readyLabel}: ${guestResult.playlist.name}. ${guestAnnouncementMeta(guestResult.playlist, editing, t)}`
    : ''

  return (
    <>
      {spotifyResult && spotify ? (
        <SpotifyPreviewResult
          titleId={titleId}
          outcome={spotifyResult}
          session={spotify.session}
          actions={spotify.actions}
          editing={editing}
          requestedTrackCount={requestedTrackCount}
          focusOnArrival={spotify.focusOnArrival}
          copied={copied}
          onCopy={onCopy}
          onGenerateAgain={onRetry}
          onAdjust={onAdjust}
          onCreateAnother={onCreateAnother}
        />
      ) : guestResult ? (
        <output className="sr-only">{announcement}</output>
      ) : (
        <>
          <h2 id={titleId} className="type-heading text-ink">
            {readyLabel}
          </h2>
          <output className="sr-only">{announcement}</output>
        </>
      )}
      {guestResult ? (
        <GuestReadyResult
          titleId={titleId}
          readyLabel={readyLabel}
          playlist={guestResult.playlist}
          editing={editing}
          requestedTrackCount={requestedTrackCount}
          preparedTransfer={preparedTransfer}
          onTransferPrepared={onTransferPrepared}
          onRegenerate={onRetry}
          onAdjust={onAdjust}
          onCreateAnother={onCreateAnother}
        />
      ) : null}
    </>
  )
}
