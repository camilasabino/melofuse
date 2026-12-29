import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  isSpotifyIFrameAPIStuck,
  loadSpotifyIFrameAPI,
  resetSpotifyIFrameAPIForTests,
  SPOTIFY_IFRAME_API_SRC,
  trackEmbedEntity,
  type SpotifyIFrameAPI,
} from '@/lib/spotify-iframe-api'

function announceApi(api: SpotifyIFrameAPI) {
  const target = window as Window & {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void
  }
  target.onSpotifyIframeApiReady?.(api)
}

describe('spotify iframe api loader', () => {
  afterEach(() => {
    resetSpotifyIFrameAPIForTests()
    document
      .querySelectorAll(`script[src="${SPOTIFY_IFRAME_API_SRC}"]`)
      .forEach((node) => node.remove())
    vi.useRealTimers()
  })

  it('builds track embed entities for the controller', () => {
    expect(trackEmbedEntity('abc123')).toBe('spotify:track:abc123')
  })

  it('loads the official script once and reuses the API', async () => {
    const first = loadSpotifyIFrameAPI(1000)
    const second = loadSpotifyIFrameAPI(1000)

    expect(document.querySelectorAll(`script[src="${SPOTIFY_IFRAME_API_SRC}"]`)).toHaveLength(
      1,
    )

    const api: SpotifyIFrameAPI = {
      createController: vi.fn(),
    }
    announceApi(api)

    await expect(first).resolves.toBe(api)
    await expect(second).resolves.toBe(api)
    expect(
      document.querySelectorAll(`script[src="${SPOTIFY_IFRAME_API_SRC}"]`),
    ).toHaveLength(1)
  })

  it('rejects when the script times out', async () => {
    vi.useFakeTimers()
    const pending = loadSpotifyIFrameAPI(25)
    const expectation = expect(pending).rejects.toThrow(/Timed out/i)
    await vi.advanceTimersByTimeAsync(30)
    await expectation
    vi.useRealTimers()
  })

  it('requests the script again after it failed to load', async () => {
    const script = () =>
      document.querySelector<HTMLScriptElement>(`script[src="${SPOTIFY_IFRAME_API_SRC}"]`)
    const first = loadSpotifyIFrameAPI(1000)
    const failed = script()
    failed?.dispatchEvent(new Event('error'))
    await expect(first).rejects.toThrow(/Failed to load/i)

    const second = loadSpotifyIFrameAPI(1000)
    expect(script()).not.toBeNull()
    expect(script()).not.toBe(failed)

    const api: SpotifyIFrameAPI = { createController: vi.fn() }
    announceApi(api)
    await expect(second).resolves.toBe(api)
  })

  it('keeps an API that arrives after the timeout for the next attempt', async () => {
    vi.useFakeTimers()
    const pending = expect(loadSpotifyIFrameAPI(25)).rejects.toThrow(/Timed out/i)
    await vi.advanceTimersByTimeAsync(30)
    await pending

    const api: SpotifyIFrameAPI = { createController: vi.fn() }
    announceApi(api)

    await expect(loadSpotifyIFrameAPI(25)).resolves.toBe(api)
  })

  it('is stuck only while its script stays in the page without an API', async () => {
    vi.useFakeTimers()
    expect(isSpotifyIFrameAPIStuck()).toBe(false)
    const pending = expect(loadSpotifyIFrameAPI(25)).rejects.toThrow(/Timed out/i)
    await vi.advanceTimersByTimeAsync(30)
    await pending
    expect(isSpotifyIFrameAPIStuck()).toBe(true)

    announceApi({ createController: vi.fn() })
    expect(isSpotifyIFrameAPIStuck()).toBe(false)
  })
})
