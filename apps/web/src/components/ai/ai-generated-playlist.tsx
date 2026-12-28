import { useId, useMemo, type ReactNode, type RefObject } from 'react'
import type {
  AiIntentSummary,
  AiSessionDestinationDto,
  TrackDto,
} from '@melofuse/contracts'
import type { CassetteLabel } from '@/components/brand/cassette'
import { ProviderCredits } from '@/components/brand/provider-credits'
import {
  CuratedTracks,
  type TrackEditing,
} from '@/components/playlist/curated-tracks'
import { DiscoverFromResultProvider } from '@/components/playlist/discover-from-result'
import { aiResultSource } from '@/components/playlist/discover-result-source'
import { GeneratedTrackList } from '@/components/playlist/generated-track-list'
import { guestArtwork } from '@/components/playlist/generation-result-helpers'
import { FuselistStatus } from '@/components/playlist/fuselist-status'
import { GuestCover } from '@/components/playlist/guest-cover'
import { CreateAnotherButton } from '@/components/playlist/generation-result-parts'
import { PlaylistPreview } from '@/components/playlist/playlist-preview'
import { PreviewStage } from '@/components/playlist/preview-stage'
import { songInkFor } from '@/components/playlist/song-ink'
import {
  curatedTracks,
  resultKeyOf,
  totalDurationMs,
} from '@/components/playlist/track-curation'
import type { AiGeneratedExecution } from '@/hooks/use-ai-session'
import { useT } from '@/i18n/use-t'
import type { AppMode } from '@/lib/capabilities'
import { LASTFM_URL } from '@/lib/lastfm'
import { formatSongCount } from '@/lib/song-count'
import { formatListeningTime } from '@/lib/utils'
import { isSpotifyDestination } from './ai-destination-state'
import { PlaylistTitleField } from '@/components/spotify-destination/playlist-title-field'
import { AiUnmetConstraints } from './ai-unmet-constraints'

type AiGeneratedPlaylistProps = Readonly<{
  intent: AiIntentSummary
  result: AiGeneratedExecution
  title: string | null
  suggestedTitle: string
  onTitleChange: (title: string | null) => void
  isTitleLocked: boolean
  isExpired: boolean
  hasNews: boolean
  destination: AiSessionDestinationDto | null
  editing: TrackEditing
  mode: AppMode
  headingRef: RefObject<HTMLHeadingElement | null>
  onStartOver: () => void
  showTracks?: boolean
  trackAccessory?: (track: TrackDto, position: number) => ReactNode
  offersDiscover?: boolean
  interpretation?: ReactNode
  expiry: ReactNode
  notes: ReactNode
  actions: ReactNode
}>

export function AiGeneratedPlaylist({
  intent,
  result,
  title,
  suggestedTitle,
  onTitleChange,
  isTitleLocked,
  isExpired,
  hasNews,
  destination,
  editing,
  mode,
  headingRef,
  onStartOver,
  showTracks = true,
  trackAccessory,
  offersDiscover = false,
  interpretation,
  expiry,
  notes,
  actions,
}: AiGeneratedPlaylistProps) {
  const t = useT()
  const { playlist } = result
  const artwork = guestArtwork(playlist.coverArtwork)
  const titleId = useId()
  const kept = useMemo(
    () => curatedTracks(playlist.tracks, editing.curation),
    [playlist.tracks, editing.curation],
  )
  const isCurated = editing.curation.removed.length > 0
  const trackCount = isCurated ? kept.length : result.trackCount
  const durationMs = isCurated
    ? totalDurationMs(kept.map(({ track }) => track))
    : result.durationMs
  const meta = [
    formatSongCount(trackCount, t),
    durationMs > 0 ? formatListeningTime(durationMs) : null,
  ]
    .filter(Boolean)
    .join(' · ')
  const hasUnmetDuration = result.unmetConstraints.some(
    (constraint) => constraint.type === 'duration',
  )
  const requestedDuration =
    intent.targetDurationMinutes !== null && !hasUnmetDuration
      ? t('ai.result.durationRequested', {
          minutes: intent.targetDurationMinutes,
        })
      : null
  const published = destination?.status === 'published' ? destination : null
  const canPlayPreview = mode === 'spotify'
  const keptTracks = useMemo(() => kept.map(({ track }) => track), [kept])
  const hasUnmet = showTracks && result.unmetConstraints.length > 0
  const songInk = songInkFor(playlist.seeds)
  let label: CassetteLabel = isExpired ? 'dead' : 'raw'
  if (published) {
    label = 'ai'
  }

  const originalPositions = new Map(
    kept.map(({ track, occurrence }) => [track, occurrence.position]),
  )
  const accessory = trackAccessory
    ? (track: TrackDto, position: number) =>
        trackAccessory(track, originalPositions.get(track) ?? position)
    : undefined
  const playerAccessory = trackAccessory
    ? (track: TrackDto) => trackAccessory(track, originalPositions.get(track)!)
    : undefined

  const trackList: ReactNode = showTracks || canPlayPreview ? (
    <CuratedTracks tracks={playlist.tracks} editing={editing}>
      {({ tracks, sideB, rowAction, toolbar, resultKey }) =>
        canPlayPreview ? (
          <PlaylistPreview
            mode="full"
            tracks={tracks}
            sideB={sideB}
            toolbar={toolbar}
            songInk={songInk}
            spotifyId={published?.spotifyId}
            spotifyUrl={published?.spotifyUrl}
            rowAction={playerAccessory ?? rowAction}
            resultKey={resultKey}
            showList={showTracks}
          />
        ) : (
          <div className="fuselist-songs">
            <GeneratedTrackList
              tracks={tracks}
              sideB={sideB}
              header={toolbar}
              songInk={songInk}
              accessory={accessory}
              rowAction={rowAction}
            />
          </div>
        )
      }
    </CuratedTracks>
  ) : null

  return (
    <section aria-labelledby={titleId} className="animate-fade-up">
      <PreviewStage
        hasPlayer={canPlayPreview}
        hasNews={hasNews}
        identity={
          <PlaylistTitleField
            label={label}
            tracks={keptTracks}
            resultKey={resultKeyOf(playlist.tracks)}
            titleId={titleId}
            title={title}
            suggestedTitle={suggestedTitle}
            onTitleChange={onTitleChange}
            isLocked={isTitleLocked}
            headingRef={headingRef}
            status={
              published ? null : (
                <FuselistStatus>
                  {t(
                    isSpotifyDestination(destination)
                      ? 'ai.result.eyebrow'
                      : 'ai.result.previewNote',
                  )}
                </FuselistStatus>
              )
            }
          >
            <div className="flex items-start gap-3 pt-1">
              <GuestCover artwork={artwork} />
              <div className="min-w-0 space-y-1">
                <p className="text-support text-ink-secondary">
                  {meta}
                  {requestedDuration ? <span> · {requestedDuration}</span> : null}
                </p>
                {expiry}
              </div>
            </div>
          </PlaylistTitleField>
        }
        actions={actions}
        notes={
          <>
            {hasUnmet ? (
              <AiUnmetConstraints
                constraints={result.unmetConstraints}
                isPublished={published !== null}
              />
            ) : null}
            {notes}
          </>
        }
        music={
          <DiscoverFromResultProvider
            source={offersDiscover ? aiResultSource(intent) : null}
          >
            {trackList}
          </DiscoverFromResultProvider>
        }
        recipe={interpretation}
        after={
          <>
            <CreateAnotherButton onClick={onStartOver} />
            <ProviderCredits spotify lastFmHref={LASTFM_URL} />
          </>
        }
      />
    </section>
  )
}
