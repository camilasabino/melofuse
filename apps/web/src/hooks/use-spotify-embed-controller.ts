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
  type StartCommand,
} from '@/lib/embed-playback'
import {
  createSpotifyEmbedController,
  loadSpotifyIFrameAPI,
  trackEmbedEntity,
  type SpotifyEmbedController,
} from '@/lib/spotify-iframe-api'

export type EmbedControllerStatus =
  | 'loading'
  | 'ready'
  | 'fallback'
  | 'unavailable'

export const SILENT_START_WAIT_MS = 10_000
export const STALLED_START_WAIT_MS = 2_000
export const END_SILENCE_GRACE_MS = 500

type UseSpotifyEmbedControllerOptions = Readonly<{
  enabled: boolean
  seedTrackId: string | null
  height?: number
  onEnded?: (trackUri: string) => void
}>

type Timer = 'silentStart' | 'stalledStart' | 'silentEnd'

export function useSpotifyEmbedController({
  enabled,
  seedTrackId,
  height = 152,
  onEnded,
}: UseSpotifyEmbedControllerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const controllerRef = useRef<SpotifyEmbedController | null>(null)
  const loadedUriRef = useRef<string | null>(null)
  const playbackRef = useRef<EmbedPlayback>(CUED_PLAYBACK)
  const timersRef = useRef<Partial<Record<Timer, number>>>({})
  const onEndedRef = useRef(onEnded)
  onEndedRef.current = onEnded
  const [phase, setPhase] = useState<PlaybackPhase>(CUED_PLAYBACK.phase)
  const statusRef = useRef<EmbedControllerStatus>(
    enabled && seedTrackId ? 'loading' : 'unavailable',
  )
  const [status, setStatus] = useState<EmbedControllerStatus>(
    statusRef.current,
  )

  function updateStatus(next: EmbedControllerStatus) {
    statusRef.current = next
    setStatus(next)
  }

  function apply(next: EmbedPlayback) {
    playbackRef.current = next
    setPhase(next.phase)
  }

  function cancel(...timers: Timer[]) {
    for (const timer of timers) {
      window.clearTimeout(timersRef.current[timer])
      delete timersRef.current[timer]
    }
  }

  function schedule(timer: Timer, delayMs: number, run: () => void) {
    cancel(timer)
    timersRef.current[timer] = window.setTimeout(run, delayMs)
  }

  function cancelTimers() {
    cancel('silentStart', 'stalledStart', 'silentEnd')
  }

  function markBlocked() {
    if (playbackRef.current.phase === 'starting') {
      apply({ ...playbackRef.current, phase: 'blocked' })
    }
  }

  function finish(trackUri: string) {
    cancelTimers()
    apply(endedPlayback(playbackRef.current))
    onEndedRef.current?.(trackUri)
  }

  function watchStart(report: PlaybackReport) {
    const isWaiting = playbackRef.current.phase === 'starting'
    if (!isWaiting || report.isBuffering || !report.isPaused) {
      cancel('silentStart', 'stalledStart')
      return
    }

    cancel('silentStart')
    if (timersRef.current.stalledStart === undefined) {
      schedule('stalledStart', STALLED_START_WAIT_MS, markBlocked)
    }
  }

  function watchEnd(trackUri: string, report: PlaybackReport) {
    cancel('silentEnd')
    if (playbackRef.current.isEnding) {
      const remainingMs = report.duration - report.position
      schedule('silentEnd', remainingMs + END_SILENCE_GRACE_MS, () => {
        finish(trackUri)
      })
    }
  }

  function handlePlaybackUpdate(data: Record<string, unknown> | undefined) {
    const update = readPlaybackUpdate(data)
    if (!update || update.trackUri !== loadedUriRef.current) {
      return
    }

    const hadEnded = playbackRef.current.phase === 'ended'
    const next = playbackAfter(playbackRef.current, update.report)
    if (next.phase === 'ended' && !hadEnded) {
      playbackRef.current = next
      finish(update.trackUri)
      return
    }

    apply(next)
    watchStart(update.report)
    watchEnd(update.trackUri, update.report)
  }

  function requestStart(command: StartCommand): boolean {
    cancelTimers()
    apply(startRequested(playbackRef.current, command))
    schedule('silentStart', SILENT_START_WAIT_MS, markBlocked)
    try {
      controllerRef.current?.[command]()
    } catch {
      cancelTimers()
      apply(CUED_PLAYBACK)
      return false
    }
    return true
  }

  function isReady(): boolean {
    return controllerRef.current !== null && statusRef.current === 'ready'
  }

  function loadPaused(trackId: string) {
    cancelTimers()
    apply(CUED_PLAYBACK)
    loadedUriRef.current = trackEmbedEntity(trackId)
    try {
      controllerRef.current?.pause()
      controllerRef.current?.loadEntity(loadedUriRef.current)
    } catch {
      return
    }
  }

  function load(trackId: string): boolean {
    if (!isReady()) {
      return false
    }

    cancelTimers()
    apply(CUED_PLAYBACK)
    loadedUriRef.current = trackEmbedEntity(trackId)
    try {
      controllerRef.current?.loadEntity(loadedUriRef.current)
    } catch {
      return false
    }
    return requestStart('play')
  }

  function press(trackId: string): boolean {
    if (!isReady()) {
      return false
    }
    if (loadedUriRef.current !== trackEmbedEntity(trackId)) {
      return load(trackId)
    }
    if (playbackRef.current.phase === 'playing') {
      try {
        controllerRef.current?.pause()
      } catch {
        return false
      }
      return true
    }
    return requestStart(startCommand(playbackRef.current))
  }

  function isPlaying(): boolean {
    const current = playbackRef.current.phase
    return current === 'playing' || current === 'starting'
  }

  useEffect(() => {
    if (!enabled || !seedTrackId) {
      updateStatus('unavailable')
      return
    }

    const container = containerRef.current
    if (!container) {
      updateStatus('fallback')
      return
    }

    let cancelled = false
    updateStatus('loading')

    const element = document.createElement('div')
    container.replaceChildren(element)

    function onPlaybackUpdate(event?: { data?: Record<string, unknown> }) {
      if (!cancelled) {
        handlePlaybackUpdate(event?.data)
      }
    }

    void loadSpotifyIFrameAPI()
      .then((api) =>
        createSpotifyEmbedController(api, element, {
          uri: trackEmbedEntity(seedTrackId),
          width: '100%',
          height,
        }),
      )
      .then((controller) => {
        if (cancelled) {
          controller.destroy()
          return
        }
        controllerRef.current = controller
        const seedUri = trackEmbedEntity(seedTrackId)
        loadedUriRef.current ??= seedUri
        if (loadedUriRef.current !== seedUri) {
          controller.loadEntity(loadedUriRef.current)
        }
        controller.addListener('ready', () => {
          if (!cancelled) {
            updateStatus('ready')
          }
        })
        controller.addListener('playback_update', onPlaybackUpdate)
        updateStatus('ready')
      })
      .catch(() => {
        if (!cancelled) {
          controllerRef.current = null
          updateStatus('fallback')
        }
      })

    return () => {
      cancelled = true
      loadedUriRef.current = null
      cancelTimers()
      apply(CUED_PLAYBACK)
      const controller = controllerRef.current
      controllerRef.current = null
      try {
        controller?.removeListener('playback_update', onPlaybackUpdate)
        controller?.destroy()
      } catch {
        // Controller may already be gone after a failed init.
      }
      container.replaceChildren()
    }
  }, [enabled, height, seedTrackId])

  return {
    containerRef,
    status,
    phase,
    press,
    load,
    loadPaused,
    isPlaying,
  }
}
