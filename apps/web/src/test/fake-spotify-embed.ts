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

/*
  Like the real API, every loadEntity() is a new page in the frame that must say "ready" again.
  While `answers` is off, the frame gets no embed and nothing is reported.
*/
export function installFakeSpotifyEmbed({ answers = true } = {}) {
  let isAnswering = answers
  let frame: HTMLElement | null = null
  let listeners = new Map<string, Set<Listener>>()

  function emit(event: string, data?: Record<string, unknown>) {
    listeners.get(event)?.forEach((listener) => listener({ data }))
  }

  function answer() {
    if (isAnswering) {
      emit('ready')
    }
  }

  const controller = {
    loadEntity: vi.fn<SpotifyEmbedController['loadEntity']>(answer),
    loadUri: vi.fn<SpotifyEmbedController['loadUri']>(),
    play: vi.fn<SpotifyEmbedController['play']>(),
    pause: vi.fn<SpotifyEmbedController['pause']>(),
    resume: vi.fn<SpotifyEmbedController['resume']>(),
    destroy: vi.fn<SpotifyEmbedController['destroy']>(() => {
      frame?.remove()
      listeners = new Map()
    }),
  }
  const createController = vi.fn<iframeApi.SpotifyIFrameAPI['createController']>(
    (element, _options, callback) => {
      frame = document.createElement('div')
      element.replaceWith(frame)
      callback({
        ...controller,
        addListener: (event, handler) => {
          const set = listeners.get(event) ?? new Set()
          set.add(handler)
          listeners.set(event, set)
          if (event === 'ready') {
            queueMicrotask(answer)
          }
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
  )

  vi.spyOn(iframeApi, 'loadSpotifyIFrameAPI').mockResolvedValue({ createController })

  function report(trackUri: string, values: Report = {}) {
    act(() => {
      emit('playback_update', {
        playingURI: trackUri,
        isPaused: false,
        isBuffering: false,
        position: 0,
        duration: FAKE_DURATION_MS,
        ...values,
      })
    })
  }

  return {
    ...controller,
    createController,
    report,
    setAnswering(next: boolean) {
      isAnswering = next
    },
    sayReady() {
      act(() => emit('ready'))
    },
    loadFrame() {
      act(() => {
        frame?.dispatchEvent(new Event('load'))
      })
    },
    clearCommands() {
      createController.mockClear()
      Object.values(controller).forEach((command) => command.mockClear())
    },
  }
}
