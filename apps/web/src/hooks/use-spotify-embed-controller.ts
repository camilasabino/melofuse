import { useEffect, useRef, useState } from 'react'
import {
  CUED_PLAYBACK,
  endedPlayback,
  playbackAfter,
  readPlaybackUpdate,
  startCommand,
  startRequested,
  type EmbedPlayback,
  type PlaybackPhase,
  type PlaybackReport,
} from '@/lib/embed-playback'
import { createNamedTimers } from '@/lib/named-timers'
import {
  connectSpotifyEmbed,
  type EmbedConnectionStatus,
  type SpotifyEmbedConnection,
} from '@/lib/spotify-embed-connection'
import { trackEmbedEntity } from '@/lib/spotify-iframe-api'

export const SILENT_START_WAIT_MS = 10_000
export const STALLED_START_WAIT_MS = 2_000
export const END_SILENCE_GRACE_MS = 500
export const SLOW_BUFFERING_MS = 3_000

type UseSpotifyEmbedControllerOptions = Readonly<{
  enabled: boolean
  seedTrackId: string | null
  height?: number
  onEnded?: (trackUri: string) => void
}>

type Timer = 'silentStart' | 'stalledStart' | 'silentEnd' | 'slowBuffering'

function isUnavailable(status: EmbedConnectionStatus): boolean {
  return status === 'failed' || status === 'needs-reload'
}

export function useSpotifyEmbedController({
  enabled,
  seedTrackId,
  height = 152,
  onEnded,
}: UseSpotifyEmbedControllerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const connectionRef = useRef<SpotifyEmbedConnection | null>(null)
  const loadedUriRef = useRef<string | null>(null)
  const playbackRef = useRef<EmbedPlayback>(CUED_PLAYBACK)
  const startsOnRetryRef = useRef(false)
  const [timers] = useState(() => createNamedTimers<Timer>())
  const onEndedRef = useRef(onEnded)
  onEndedRef.current = onEnded
  const [phase, setPhase] = useState<PlaybackPhase>(CUED_PLAYBACK.phase)
  const [isBuffering, setIsBuffering] = useState(false)
  const statusRef = useRef<EmbedConnectionStatus>('loading')
  const [status, setStatus] = useState<EmbedConnectionStatus>('loading')

  function apply(next: EmbedPlayback) {
    playbackRef.current = next
    setPhase(next.phase)
  }

  function stopWatching() {
    timers.cancelAll()
    setIsBuffering(false)
  }

  function finish(trackUri: string) {
    stopWatching()
    apply(endedPlayback(playbackRef.current))
    onEndedRef.current?.(trackUri)
  }

  function requestStart() {
    const { current } = playbackRef
    apply(startRequested(current, startCommand(current)))
  }

  function start() {
    const command = startCommand(playbackRef.current)
    stopWatching()
    requestStart()
    timers.schedule('silentStart', SILENT_START_WAIT_MS, markBlocked)
    connectionRef.current?.send(command)
  }

  function open(trackUri: string) {
    stopWatching()
    loadedUriRef.current = trackUri
    connectionRef.current?.open(trackUri)
  }

  function markBlocked() {
    if (playbackRef.current.phase === 'starting') {
      apply({ ...playbackRef.current, phase: 'blocked' })
    }
  }

  function handleStatus(next: EmbedConnectionStatus) {
    statusRef.current = next
    setStatus(next)
    if (isUnavailable(next)) {
      stopWatching()
      startsOnRetryRef.current = playbackRef.current.phase === 'starting'
      apply(CUED_PLAYBACK)
    }
  }

  function handleReady() {
    if (playbackRef.current.phase === 'starting') {
      start()
    }
  }

  function watchStart(report: PlaybackReport) {
    const isWaiting = playbackRef.current.phase === 'starting'
    if (!isWaiting || report.isBuffering || !report.isPaused) {
      timers.cancel('silentStart', 'stalledStart')
      return
    }

    timers.cancel('silentStart')
    if (!timers.isPending('stalledStart')) {
      timers.schedule('stalledStart', STALLED_START_WAIT_MS, markBlocked)
    }
  }

  // Spotify keeps its own buffer, so a slow song is only announced: restarting it would discard what it has.
  function watchBuffering(report: PlaybackReport, hasMoved: boolean) {
    const { phase: current } = playbackRef.current
    const isHeldUp =
      report.isBuffering &&
      (current === 'starting' || (current === 'playing' && !report.isPaused))
    if (!isHeldUp) {
      timers.cancel('slowBuffering')
      setIsBuffering(false)
      return
    }

    if (hasMoved || !timers.isPending('slowBuffering')) {
      timers.schedule('slowBuffering', SLOW_BUFFERING_MS, () => setIsBuffering(true))
    }
  }

  function watchEnd(trackUri: string, report: PlaybackReport) {
    timers.cancel('silentEnd')
    if (playbackRef.current.isEnding) {
      const remainingMs = report.duration - report.position
      timers.schedule('silentEnd', remainingMs + END_SILENCE_GRACE_MS, () => {
        finish(trackUri)
      })
    }
  }

  function handlePlaybackUpdate(data: Record<string, unknown> | undefined) {
    const update = readPlaybackUpdate(data)
    if (!update || update.trackUri !== loadedUriRef.current) {
      return
    }

    const previous = playbackRef.current
    const next = playbackAfter(previous, update.report)
    if (next.phase === 'ended' && previous.phase !== 'ended') {
      playbackRef.current = next
      finish(update.trackUri)
      return
    }

    apply(next)
    watchStart(update.report)
    watchBuffering(update.report, next.position !== previous.position)
    watchEnd(update.trackUri, update.report)
  }

  function loadPaused(trackId: string) {
    connectionRef.current?.send('pause')
    apply(CUED_PLAYBACK)
    open(trackEmbedEntity(trackId))
  }

  function load(trackId: string) {
    apply(startRequested(CUED_PLAYBACK, 'play'))
    open(trackEmbedEntity(trackId))
  }

  function press(trackId: string) {
    if (loadedUriRef.current !== trackEmbedEntity(trackId)) {
      load(trackId)
      return
    }
    if (isUnavailable(statusRef.current)) {
      startsOnRetryRef.current = true
      retry()
      return
    }
    if (statusRef.current !== 'ready') {
      requestStart()
      return
    }
    if (playbackRef.current.phase === 'playing') {
      connectionRef.current?.send('pause')
      return
    }
    start()
  }

  function retry() {
    if (statusRef.current !== 'stalled' && !isUnavailable(statusRef.current)) {
      return
    }
    if (isUnavailable(statusRef.current) && startsOnRetryRef.current) {
      requestStart()
    }
    connectionRef.current?.retry()
  }

  function isPlaying(): boolean {
    const current = playbackRef.current.phase
    return current === 'playing' || current === 'starting'
  }

  useEffect(() => {
    const container = containerRef.current
    if (!enabled || !seedTrackId || !container) {
      return
    }

    const seedUri = trackEmbedEntity(seedTrackId)
    loadedUriRef.current = seedUri
    const connection = connectSpotifyEmbed({
      container,
      uri: seedUri,
      height,
      onStatus: handleStatus,
      onReady: handleReady,
      onPlaybackUpdate: handlePlaybackUpdate,
    })
    connectionRef.current = connection

    return () => {
      connectionRef.current = null
      connection.close()
      loadedUriRef.current = null
      stopWatching()
      apply(CUED_PLAYBACK)
    }
  }, [enabled, height, seedTrackId])

  return {
    containerRef,
    status,
    phase,
    isBuffering,
    press,
    load,
    loadPaused,
    retry,
    isPlaying,
  }
}
