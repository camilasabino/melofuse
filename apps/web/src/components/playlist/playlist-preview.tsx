import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { useMutation } from '@tanstack/react-query'
import { Speaker } from 'lucide-react'
import type { StartPlaybackRequest, TrackDto } from '@melofuse/contracts'
import { api, ApiError } from '@/lib/api'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import { DevicePlayFeedback } from '@/components/playlist/device-play-feedback'
import { DeviceTargetControl } from '@/components/playlist/device-target-control'
import { DeviceTrackList } from '@/components/playlist/device-track-list'
import { InPagePlaylistPlayer } from '@/components/playlist/in-page-playlist-player'
import type { SongInk } from '@/components/playlist/song-ink'
import {
  segmentGroupClass,
  segmentOptionClass,
} from '@/components/ui/segment-styles'
import { Button } from '@/components/ui/button'
import { useListeningPosition } from '@/hooks/use-listening-position'
import { usePlaybackDevices } from '@/hooks/use-playback-devices'
import { useTrackSheet } from '@/hooks/use-track-sheet'
import { useT } from '@/i18n/use-t'
import { getApiErrorMessage } from '@/lib/api-error'
import {
  readPlaybackPreference,
  rememberPlaybackPreference,
  type ListenMode,
} from '@/lib/playback-preference'
import { resolveSpotifyUrl } from '@/lib/spotify-links'
import { cn, focusRing } from '@/lib/utils'

type PlayVariables = Readonly<{
  request: StartPlaybackRequest
  deviceName: string
}>

type PlayIntent = { type: 'all' } | { type: 'track'; track: TrackDto }

const LISTEN_MODES: readonly ListenMode[] = ['here', 'device']

type PlaylistPreviewProps = Readonly<{
  tracks?: TrackDto[]
  sideB?: TrackDto | null
  toolbar?: ReactNode
  songInk?: SongInk
  spotifyId?: string | null
  spotifyUrl?: string | null
  mode?: 'full' | 'embed'
  rowAction?: TrackRowAction
  showList?: boolean
  resultKey?: string
}>

type Translate = ReturnType<typeof useT>

function isDeviceMissingError(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false
  }
  return (
    error.code === 'NO_ACTIVE_DEVICE' ||
    error.code === 'PLAYBACK_NOT_FOUND' ||
    /no active device|device not found/i.test(error.message)
  )
}

function resolvePlayErrorMessage(error: unknown, t: Translate): string {
  if (error instanceof ApiError && isDeviceMissingError(error)) {
    return t('preview.deviceMissing')
  }
  if (error instanceof ApiError) {
    return getApiErrorMessage(error, t, 'preview.playError')
  }
  return t('preview.playError')
}

function ListenModeTabs({
  value,
  onChange,
  tabId,
  panelId,
}: Readonly<{
  value: ListenMode
  onChange: (mode: ListenMode) => void
  tabId: (mode: ListenMode) => string
  panelId: string
}>) {
  const t = useT()
  const tabRefs = useRef<Partial<Record<ListenMode, HTMLButtonElement | null>>>(
    {},
  )
  const labels: Record<ListenMode, string> = {
    here: t('preview.modeHere'),
    device: t('preview.modeDevice'),
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = LISTEN_MODES.indexOf(value)
    let next: ListenMode | undefined
    if (event.key === 'ArrowRight') {
      next = LISTEN_MODES[(index + 1) % LISTEN_MODES.length]
    } else if (event.key === 'ArrowLeft') {
      next = LISTEN_MODES.at(index - 1)
    } else if (event.key === 'Home') {
      next = LISTEN_MODES[0]
    } else if (event.key === 'End') {
      next = LISTEN_MODES.at(-1)
    }
    if (!next) {
      return
    }
    event.preventDefault()
    onChange(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <div
      className={cn(
        segmentGroupClass,
        'grid w-full auto-cols-fr grid-flow-col gap-0.5',
      )}
      role="tablist"
      aria-label={t('preview.modeLabel')}
    >
      {LISTEN_MODES.map((mode) => {
        const selected = value === mode
        return (
          <button
            key={mode}
            ref={(element) => {
              tabRefs.current[mode] = element
            }}
            id={tabId(mode)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(mode)}
            onKeyDown={handleKeyDown}
            className={cn(
              segmentOptionClass(selected, 'sm'),
              focusRing,
            )}
          >
            {labels[mode]}
          </button>
        )
      })}
    </div>
  )
}

export function PlaylistPreview({
  tracks = [],
  sideB = null,
  toolbar,
  songInk,
  spotifyId,
  spotifyUrl,
  mode = 'full',
  rowAction,
  resultKey,
  showList = true,
}: PlaylistPreviewProps) {
  const t = useT()
  const tabsId = useId()
  const panelId = `${tabsId}-panel`
  const deviceSelectId = `${tabsId}-device`
  const tabId = (listenMode: ListenMode) => `${tabsId}-tab-${listenMode}`
  const list = useMemo(
    () => tracks.filter((track) => track.id && track.name && track.uri),
    [tracks],
  )
  const embedId = spotifyId?.trim() || null
  const contextUri = embedId ? `spotify:playlist:${embedId}` : undefined
  const playlistOpenUrl = resolveSpotifyUrl('playlist', spotifyUrl, embedId)
  const openSpotifyHref = playlistOpenUrl ?? 'https://open.spotify.com/'
  const hasTracks = list.length > 0
  const canConnect = mode === 'full' && hasTracks
  const [listenMode, setListenMode] = useState<ListenMode>(() =>
    hasTracks ? (readPlaybackPreference().mode ?? 'here') : 'device',
  )
  const [activeUri, setActiveUri] = useState<string | null>(null)
  const [lastIntent, setLastIntent] = useState<PlayIntent | null>(null)
  const playback = usePlaybackDevices(
    mode === 'full' && listenMode === 'device',
  )
  const listening = useListeningPosition(resultKey)
  const sheet = useTrackSheet(list, sideB, listening)
  const playMutation = useMutation({
    mutationFn: ({ request }: PlayVariables) => api.playOnSpotify(request),
  })

  if (
    activeUri &&
    !playMutation.isPending &&
    !list.some((track) => track.uri === activeUri)
  ) {
    setActiveUri(null)
  }

  if (!hasTracks) {
    return null
  }

  const showSwitcher = canConnect
  const showEmbed = mode === 'embed' || listenMode === 'here'
  const showConnect = canConnect && listenMode === 'device'
  const canStartPlayback = Boolean(playback.device) && !playback.loadError
  const playError = playMutation.isError
    ? resolvePlayErrorMessage(playMutation.error, t)
    : null
  let status: string | null = null
  if (playMutation.isPending) {
    status = t('preview.playSending')
  } else if (playMutation.isSuccess) {
    status = t('preview.playSentTo', {
      device: playMutation.variables.deviceName,
    })
  }

  function startPlay(request: StartPlaybackRequest) {
    const { device } = playback
    if (!device) {
      return
    }
    playback.prefer(device.id)
    playMutation.mutate({
      request: { ...request, deviceId: device.id },
      deviceName: device.name,
    })
  }

  function playPlaylist() {
    setActiveUri(null)
    setLastIntent({ type: 'all' })
    if (contextUri) {
      startPlay({ contextUri })
      return
    }
    startPlay({ uris: list.map((track) => track.uri) })
  }

  function playTrack(track: TrackDto) {
    listening.remember({ trackId: track.id })
    setActiveUri(track.uri)
    setLastIntent({ type: 'track', track })
    if (contextUri) {
      startPlay({ contextUri, offsetUri: track.uri })
      return
    }
    const startIndex = list.findIndex((item) => item.uri === track.uri)
    const sequence =
      startIndex >= 0
        ? list.slice(startIndex)
        : list.filter((item) => item.uri === track.uri)
    startPlay({ uris: sequence.map((item) => item.uri) })
  }

  const retryIntent =
    lastIntent?.type === 'track' && !list.includes(lastIntent.track)
      ? null
      : lastIntent

  function retryPlay() {
    if (!retryIntent) {
      return
    }
    if (retryIntent.type === 'all') {
      playPlaylist()
      return
    }
    playTrack(retryIntent.track)
  }

  function switchMode(next: ListenMode) {
    setListenMode(next)
    rememberPlaybackPreference({ mode: next })
    setActiveUri(null)
    playMutation.reset()
  }

  return (
    <>
      {showSwitcher ? (
        <div className="fuselist-modes">
          <ListenModeTabs
            value={listenMode}
            onChange={switchMode}
            tabId={tabId}
            panelId={panelId}
          />
        </div>
      ) : null}

      <div
        id={showSwitcher ? panelId : undefined}
        role={showSwitcher ? 'tabpanel' : undefined}
        aria-labelledby={showSwitcher ? tabId(listenMode) : undefined}
        className="contents"
      >
        {showEmbed ? (
          <InPagePlaylistPlayer
            tracks={list}
            sideB={sideB}
            toolbar={toolbar}
            songInk={songInk}
            spotifyId={embedId}
            active={listenMode === 'here' || mode === 'embed'}
            rowAction={rowAction}
            listening={listening}
            showList={showList}
          />
        ) : null}

        {showConnect ? (
          <>
            <div className="fuselist-device space-y-3">
              <p className="text-fine text-ink-secondary">{t('preview.connectHint')}</p>
              <div>
                <DeviceTargetControl
                  playback={playback}
                  selectId={deviceSelectId}
                  openSpotifyHref={openSpotifyHref}
                />
                <DevicePlayFeedback
                  status={status}
                  revealStatus={!activeUri}
                  error={playError}
                  openSpotifyHref={openSpotifyHref}
                  retrying={playMutation.isPending}
                  onRetry={retryIntent && canStartPlayback ? retryPlay : null}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                loading={playMutation.isPending && !activeUri}
                disabled={!canStartPlayback || playMutation.isPending}
                onClick={playPlaylist}
              >
                {!(playMutation.isPending && !activeUri) ? (
                  <Speaker aria-hidden className="size-4" />
                ) : null}
                {t('preview.playOnDevice')}
              </Button>
            </div>
            {showList ? (
              <div className="fuselist-songs">
                <DeviceTrackList
                  sheet={sheet}
                  header={toolbar}
                  songInk={songInk}
                  sendingUri={playMutation.isPending ? activeUri : null}
                  sentFromUri={playMutation.isSuccess ? activeUri : null}
                  disabled={!canStartPlayback || playMutation.isPending}
                  onPlayTrack={playTrack}
                  rowAction={rowAction}
                />
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </>
  )
}
