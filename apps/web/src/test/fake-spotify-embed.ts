import { act } from '@testing-library/react'
import * as iframeApi from '@/lib/spotify-iframe-api'
import type { SpotifyEmbedController } from '@/lib/spotify-iframe-api'

type Listener = (event?: { data?: Record<string, unknown> }) => void

type Report = Readonly<{
  isPaused?: boolean
  isBuffering?: boolean
  position?: number
  duration?: number
}>

export const FAKE_DURATION_MS = 30_000

export function installFakeSpotifyEmbed() {
  const listeners = new Map<string, Set<Listener>>()
  const controller = {
    loadEntity: vi.fn<SpotifyEmbedController['loadEntity']>(),
    loadUri: vi.fn<SpotifyEmbedController['loadUri']>(),
    play: vi.fn<SpotifyEmbedController['play']>(),
    pause: vi.fn<SpotifyEmbedController['pause']>(),
    resume: vi.fn<SpotifyEmbedController['resume']>(),
    destroy: vi.fn<SpotifyEmbedController['destroy']>(),
  }

  vi.spyOn(iframeApi, 'loadSpotifyIFrameAPI').mockResolvedValue({
    createController: (_element, _options, callback) => {
      callback({
        ...controller,
        addListener: (event, handler) => {
          const set = listeners.get(event) ?? new Set()
          set.add(handler)
          listeners.set(event, set)
        },
        removeListener: (event, handler) => {
          if (!handler) {
            listeners.delete(event)
            return
          }
          listeners.get(event)?.delete(handler)
        },
      })
    },
  })

  function report(trackUri: string, values: Report = {}) {
    const data = {
      playingURI: trackUri,
      isPaused: false,
      isBuffering: false,
      position: 0,
      duration: FAKE_DURATION_MS,
      ...values,
    }
    act(() => {
      listeners.get('playback_update')?.forEach((listener) => {
        listener({ data })
      })
    })
  }

  return {
    ...controller,
    report,
    clearCommands() {
      Object.values(controller).forEach((command) => command.mockClear())
    },
  }
}
