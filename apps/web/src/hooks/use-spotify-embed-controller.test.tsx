import { act, render } from '@testing-library/react'
import {
  SILENT_START_WAIT_MS,
  SLOW_BUFFERING_MS,
  STALLED_START_WAIT_MS,
  useSpotifyEmbedController,
} from '@/hooks/use-spotify-embed-controller'
import {
  OFFER_ALTERNATIVES_MS,
  READY_AFTER_LOAD_MS,
  RECOVERY_PAUSE_MS,
  RESPONSE_DEADLINE_MS,
} from '@/lib/spotify-embed-connection'
import * as iframeApi from '@/lib/spotify-iframe-api'
import { installFakeSpotifyEmbed } from '@/test/fake-spotify-embed'

const SEED_URI = 'spotify:track:track-1'
const NEXT_URI = 'spotify:track:track-2'

type Embed = ReturnType<typeof useSpotifyEmbedController>

async function renderEmbed(
  onEnded?: (trackUri: string) => void,
  options?: Parameters<typeof installFakeSpotifyEmbed>[0],
) {
  vi.useFakeTimers()
  const player = installFakeSpotifyEmbed(options)
  let embed!: Embed

  function Harness() {
    embed = useSpotifyEmbedController({
      enabled: true,
      seedTrackId: 'track-1',
      onEnded,
    })
    return <div ref={embed.containerRef} />
  }

  const view = render(<Harness />)
  await act(async () => {})

  return {
    player,
    view,
    embed: () => embed,
    run: (action: (current: Embed) => void) => {
      act(() => action(embed))
    },
    wait: (ms: number) => {
      act(() => {
        vi.advanceTimersByTime(ms)
      })
    },
    settle: (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms)),
  }
}

describe('useSpotifyEmbedController', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    iframeApi.resetSpotifyIFrameAPIForTests()
  })

  it('keeps starting while a song takes seconds to buffer', async () => {
    const { player, embed, run, wait } = await renderEmbed()

    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { isPaused: true })
    player.report(NEXT_URI, { isPaused: true, isBuffering: true })
    wait(SILENT_START_WAIT_MS)

    expect(embed().phase).toBe('starting')
    player.report(NEXT_URI, { position: 700 })
    expect(embed().phase).toBe('playing')
  })

  it('reports a blocked start when the embed stays paused, without retrying', async () => {
    const { player, embed, run, wait } = await renderEmbed()

    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { isPaused: true })
    wait(STALLED_START_WAIT_MS - 1)
    expect(embed().phase).toBe('starting')
    wait(1)

    expect(embed().phase).toBe('blocked')
    expect(player.play).toHaveBeenCalledTimes(1)
  })

  it('reports a blocked start when the embed never answers, until it plays', async () => {
    const { player, embed, run, wait } = await renderEmbed()

    run((current) => current.press('track-1'))
    wait(SILENT_START_WAIT_MS)
    expect(embed().phase).toBe('blocked')

    player.report(SEED_URI, { position: 700 })
    expect(embed().phase).toBe('playing')
  })

  it('ends once when the last report stops short of the duration', async () => {
    const onEnded = vi.fn()
    const { player, wait, run } = await renderEmbed(onEnded)

    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { position: 29_100 })
    wait(900)
    expect(onEnded).not.toHaveBeenCalled()
    wait(500)
    player.report(NEXT_URI, { position: 30_000 })

    expect(onEnded).toHaveBeenCalledExactlyOnceWith(NEXT_URI)
  })

  it('does not end when the song is paused during its last seconds', async () => {
    const onEnded = vi.fn()
    const { player, wait, run } = await renderEmbed(onEnded)

    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { position: 29_100 })
    player.report(NEXT_URI, { isPaused: true, position: 29_300 })
    wait(SILENT_START_WAIT_MS)

    expect(onEnded).not.toHaveBeenCalled()
  })

  it('ignores reports from a song that is no longer loaded', async () => {
    const onEnded = vi.fn()
    const { player, embed, run } = await renderEmbed(onEnded)

    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { position: 1_000 })
    run((current) => current.load('track-1'))
    player.report(NEXT_URI, { position: 30_000 })

    expect(onEnded).not.toHaveBeenCalled()
    expect(embed().phase).toBe('starting')
  })

  it('cancels pending timers on unmount', async () => {
    const onEnded = vi.fn()
    const { player, view, run } = await renderEmbed(onEnded)

    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { position: 29_100 })
    view.unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('useSpotifyEmbedController when Spotify does not answer', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    iframeApi.resetSpotifyIFrameAPIForTests()
  })

  async function renderSilentEmbed() {
    const view = await renderEmbed(undefined, { answers: false })

    async function failWithErrorPage() {
      view.player.loadFrame()
      await view.settle(READY_AFTER_LOAD_MS)
    }

    return {
      ...view,
      failWithErrorPage,
      async failForGood() {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          await failWithErrorPage()
          await view.settle(RECOVERY_PAUSE_MS)
        }
      },
    }
  }

  it('waits for the embed to be ready before starting the song that was pressed', async () => {
    const { player, embed, run } = await renderSilentEmbed()

    run((current) => current.press('track-1'))
    expect(embed().phase).toBe('starting')
    expect(player.play).not.toHaveBeenCalled()

    player.sayReady()
    expect(embed().status).toBe('ready')
    expect(player.play).toHaveBeenCalledTimes(1)
  })

  it('is loading from the moment another song is asked for until the embed says ready', async () => {
    const { player, embed, run } = await renderSilentEmbed()
    player.sayReady()

    run((current) => current.load('track-2'))
    expect(embed().status).toBe('loading')

    player.loadFrame()
    expect(embed().status).toBe('loading')
    player.sayReady()
    expect(embed().status).toBe('ready')
  })

  it('recreates the embed once behind an error page and then starts the song', async () => {
    const { player, embed, run, settle, failWithErrorPage } = await renderSilentEmbed()
    player.sayReady()
    run((current) => current.load('track-2'))

    await failWithErrorPage()
    expect(player.destroy).toHaveBeenCalledTimes(1)
    expect(embed().status).toBe('loading')

    player.setAnswering(true)
    await settle(RECOVERY_PAUSE_MS)

    expect(player.createController).toHaveBeenCalledTimes(2)
    expect(player.createController.mock.lastCall?.[1].uri).toBe(NEXT_URI)
    expect(player.createController.mock.calls.map(([, options]) => options.theme)).toEqual(['dark', 'dark'])
    expect(embed().status).toBe('ready')
    expect(player.play).toHaveBeenCalledTimes(1)
  })

  it('leaves a frame that is still loading alone and offers other ways out', async () => {
    const { player, embed, settle } = await renderSilentEmbed()

    await settle(OFFER_ALTERNATIVES_MS - 1)
    expect(embed().status).toBe('loading')
    await settle(1)
    expect(embed().status).toBe('stalled')
    await settle(RESPONSE_DEADLINE_MS - OFFER_ALTERNATIVES_MS - 1)
    expect(player.createController).toHaveBeenCalledTimes(1)
    expect(player.destroy).not.toHaveBeenCalled()

    player.sayReady()
    expect(embed().status).toBe('ready')
  })

  it('loads the embed again when a retry is asked for before giving up', async () => {
    const { player, embed, run, settle } = await renderSilentEmbed()
    run((current) => current.press('track-1'))
    await settle(OFFER_ALTERNATIVES_MS)

    player.setAnswering(true)
    run((current) => current.retry())
    await settle()

    expect(player.createController).toHaveBeenCalledTimes(2)
    expect(embed().status).toBe('ready')
    expect(player.play).toHaveBeenCalledTimes(1)
  })

  it('gives up at the deadline when nothing ever arrives, without restarting the frame', async () => {
    const { player, embed, settle } = await renderSilentEmbed()

    await settle(RESPONSE_DEADLINE_MS - 1)
    expect(embed().status).toBe('stalled')
    await settle(1)

    expect(embed().status).toBe('failed')
    expect(player.createController).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not extend the deadline with the automatic recovery', async () => {
    const { player, embed, settle, failWithErrorPage } = await renderSilentEmbed()

    await failWithErrorPage()
    await settle(RESPONSE_DEADLINE_MS - READY_AFTER_LOAD_MS - 1)
    expect(player.createController).toHaveBeenCalledTimes(2)
    expect(embed().status).toBe('stalled')
    await settle(1)

    expect(embed().status).toBe('failed')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('gives another song its own deadline', async () => {
    const { player, embed, run, settle } = await renderSilentEmbed()

    await settle(RESPONSE_DEADLINE_MS - 1)
    run((current) => current.load('track-2'))
    await settle(RESPONSE_DEADLINE_MS - 1)
    expect(embed().status).toBe('stalled')

    player.sayReady()
    expect(embed().status).toBe('ready')
  })

  it('stays ready when the frame finishes loading after the embed said so', async () => {
    const { player, embed, settle } = await renderSilentEmbed()

    player.sayReady()
    player.loadFrame()
    await settle(RESPONSE_DEADLINE_MS)

    expect(embed().status).toBe('ready')
    expect(player.createController).toHaveBeenCalledTimes(1)
  })

  it('gives up after the second attempt without taking it for a blocked start', async () => {
    const { player, embed, run, settle, failWithErrorPage } = await renderSilentEmbed()
    const phases = new Set<string>()

    run((current) => current.press('track-1'))
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await failWithErrorPage()
      phases.add(embed().phase)
      await settle(RECOVERY_PAUSE_MS)
    }

    expect(embed().status).toBe('failed')
    expect([...phases]).toEqual(['starting', 'cued'])
    expect(player.createController).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([
    ['starts the song when it was asked to play', true, 1],
    ['only loads the song when nothing was playing', false, 0],
  ])('%s after a retry', async (_, wasPressed, starts) => {
    const { player, embed, run, settle, failForGood } = await renderSilentEmbed()
    if (wasPressed) {
      run((current) => current.press('track-1'))
    }
    await failForGood()

    player.setAnswering(true)
    run((current) => current.retry())
    await settle()

    expect(embed().status).toBe('ready')
    expect(player.play).toHaveBeenCalledTimes(starts)
  })

  it('loads another song picked after a failure', async () => {
    const { player, embed, run, settle, failForGood } = await renderSilentEmbed()
    await failForGood()

    player.setAnswering(true)
    run((current) => current.load('track-2'))
    await settle()

    expect(player.createController.mock.lastCall?.[1].uri).toBe(NEXT_URI)
    expect(embed().status).toBe('ready')
    expect(player.play).toHaveBeenCalledTimes(1)
  })

  it('reports slow buffering without ever restarting the song', async () => {
    const { player, embed, run, settle } = await renderEmbed()
    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { position: 12_400 })
    player.clearCommands()

    player.report(NEXT_URI, { isBuffering: true, position: 12_400 })
    await settle(SLOW_BUFFERING_MS)
    expect(embed().isBuffering).toBe(true)
    expect(embed().phase).toBe('playing')
    await settle(10 * RESPONSE_DEADLINE_MS)

    expect(player.createController).not.toHaveBeenCalled()
    expect(player.loadEntity).not.toHaveBeenCalled()
    expect(player.destroy).not.toHaveBeenCalled()
    player.report(NEXT_URI, { position: 13_000 })
    expect(embed().isBuffering).toBe(false)
  })

  it('does not take a paused song that buffers for a slow one', async () => {
    const { player, embed, run, settle } = await renderEmbed()
    run((current) => current.load('track-2'))
    player.report(NEXT_URI, { position: 9_000 })

    player.report(NEXT_URI, { isBuffering: true, isPaused: true, position: 9_000 })
    await settle(SLOW_BUFFERING_MS)

    expect(embed().isBuffering).toBe(false)
  })

  it('keeps an embed that ignores repeated presses', async () => {
    const { player, embed, run, settle } = await renderEmbed()

    for (let press = 0; press < 2; press += 1) {
      run((current) => current.press('track-1'))
      await settle(SILENT_START_WAIT_MS)
      expect(embed().phase).toBe('blocked')
    }

    expect(player.createController).toHaveBeenCalledTimes(1)
    expect(player.destroy).not.toHaveBeenCalled()
  })
})
