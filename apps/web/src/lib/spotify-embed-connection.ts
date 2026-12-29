import type { StartCommand } from '@/lib/embed-playback'
import { createNamedTimers } from '@/lib/named-timers'
import {
  createSpotifyEmbedController,
  isSpotifyIFrameAPIStuck,
  loadSpotifyIFrameAPI,
  type SpotifyEmbedController,
} from '@/lib/spotify-iframe-api'

export type EmbedConnectionStatus =
  | 'loading'
  | 'stalled'
  | 'ready'
  | 'failed'
  | 'needs-reload'

export const OFFER_ALTERNATIVES_MS = 8_000
export const RECOVERY_PAUSE_MS = 1_000
export const READY_AFTER_LOAD_MS = 6_000
export const RESPONSE_DEADLINE_MS = 30_000

const MAX_ATTEMPTS = 2

type PlaybackUpdateEvent = { data?: Record<string, unknown> }

export type SpotifyEmbedConnection = Readonly<{
  open: (uri: string) => void
  retry: () => void
  send: (command: StartCommand | 'pause') => void
  close: () => void
}>

/*
  The iFrame API documents no error event, and every loadEntity() navigates the iframe. When
  Spotify answers with an error page, the frame fires "load" but the embed never says "ready",
  so only that pair is evidence of a failure, and the frame is not to be shown until "ready":
  the error page is already on screen by then. A frame that has not loaded may still be on its
  way on a slow network (a cold load took 23 s on throttled 3G), so it is never restarted:
  the listener is offered other ways out while it keeps loading, and the deadline covers
  every attempt for the same song, so the automatic recovery cannot extend the wait.
*/
export function connectSpotifyEmbed({
  container,
  uri,
  height,
  onStatus,
  onReady,
  onPlaybackUpdate,
}: Readonly<{
  container: HTMLElement
  uri: string
  height: number
  onStatus: (status: EmbedConnectionStatus) => void
  onReady: () => void
  onPlaybackUpdate: (data: Record<string, unknown> | undefined) => void
}>): SpotifyEmbedConnection {
  const timers = createNamedTimers<'offer' | 'deadline' | 'recovery'>()
  let target = uri
  let controller: SpotifyEmbedController | null = null
  let status: EmbedConnectionStatus = 'loading'
  let isOverdue = false
  let attempt = 0
  let connectionId = 0

  function setStatus(next: EmbedConnectionStatus) {
    status = next
    onStatus(next)
  }

  function showWaiting() {
    setStatus(isOverdue ? 'stalled' : 'loading')
  }

  function startWaiting() {
    isOverdue = false
    timers.cancel('recovery')
    timers.schedule('offer', OFFER_ALTERNATIVES_MS, () => {
      isOverdue = true
      showWaiting()
    })
    timers.schedule('deadline', RESPONSE_DEADLINE_MS, () => giveUp('failed'))
  }

  function giveUp(reason: 'failed' | 'needs-reload') {
    disconnect()
    timers.cancelAll()
    setStatus(reason)
  }

  function handleFrameLoad() {
    if (!controller || status === 'ready') {
      return
    }

    timers.schedule('recovery', READY_AFTER_LOAD_MS, recover)
  }

  function handleReady() {
    timers.cancelAll()
    setStatus('ready')
    onReady()
  }

  function handlePlaybackUpdate(event?: PlaybackUpdateEvent) {
    if (status === 'ready') {
      onPlaybackUpdate(event?.data)
    }
  }

  function disconnect() {
    connectionId += 1
    timers.cancel('recovery')
    const previous = controller
    controller = null
    try {
      previous?.removeListener('ready', handleReady)
      previous?.removeListener('playback_update', handlePlaybackUpdate)
      previous?.destroy()
    } catch {
      // The controller may already be gone after a failed load.
    }
    container.replaceChildren()
  }

  // The reference lists `theme` only for loadUri(), which ignores it: the controller's option is what every later load keeps.
  async function connect() {
    disconnect()
    const id = connectionId
    const element = document.createElement('div')
    container.replaceChildren(element)
    showWaiting()

    try {
      const api = await loadSpotifyIFrameAPI()
      if (id !== connectionId) {
        return
      }

      const requested = target
      const created = await createSpotifyEmbedController(api, element, {
        uri: requested,
        width: '100%',
        height,
        theme: 'dark',
      })
      if (id !== connectionId) {
        created.destroy()
        return
      }

      controller = created
      showWaiting()
      created.addListener('ready', handleReady)
      created.addListener('playback_update', handlePlaybackUpdate)
      if (target !== requested) {
        created.loadEntity(target)
      }
    } catch {
      if (id !== connectionId) {
        return
      }
      if (isSpotifyIFrameAPIStuck()) {
        giveUp('needs-reload')
        return
      }
      recover()
    }
  }

  function recover() {
    if (attempt + 1 >= MAX_ATTEMPTS) {
      giveUp('failed')
      return
    }

    disconnect()
    attempt += 1
    showWaiting()
    timers.schedule('recovery', RECOVERY_PAUSE_MS, () => void connect())
  }

  function restart() {
    attempt = 0
    startWaiting()
    void connect()
  }

  container.addEventListener('load', handleFrameLoad, true)
  restart()

  return {
    open(nextUri) {
      target = nextUri
      attempt = 0
      if (status === 'failed' || status === 'needs-reload') {
        restart()
        return
      }
      if (!controller) {
        return
      }

      startWaiting()
      showWaiting()
      try {
        controller.loadEntity(target)
      } catch {
        recover()
      }
    },
    retry: restart,
    send(command) {
      if (status === 'ready') {
        controller?.[command]()
      }
    },
    close() {
      container.removeEventListener('load', handleFrameLoad, true)
      disconnect()
      timers.cancelAll()
    },
  }
}
