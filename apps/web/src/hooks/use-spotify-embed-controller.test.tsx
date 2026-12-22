import { act, render } from '@testing-library/react'
import {
  SILENT_START_WAIT_MS,
  STALLED_START_WAIT_MS,
  useSpotifyEmbedController,
} from '@/hooks/use-spotify-embed-controller'
import * as iframeApi from '@/lib/spotify-iframe-api'
import { installFakeSpotifyEmbed } from '@/test/fake-spotify-embed'

const SEED_URI = 'spotify:track:track-1'
const NEXT_URI = 'spotify:track:track-2'

type Embed = ReturnType<typeof useSpotifyEmbedController>

async function renderEmbed(onEnded?: (trackUri: string) => void) {
  const player = installFakeSpotifyEmbed()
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
  vi.useFakeTimers()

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
