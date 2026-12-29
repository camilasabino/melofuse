export const SPOTIFY_IFRAME_API_SRC =
  'https://open.spotify.com/embed/iframe-api/v1'

const IFRAME_API_TIMEOUT_MS = 10_000

export type SpotifyEmbedController = {
  loadEntity: (
    spotifyUriOrUrl: string,
    preferVideo?: boolean,
    startAt?: number,
  ) => void
  loadUri: (
    spotifyUri: string,
    preferVideo?: boolean,
    startAt?: number,
    theme?: string,
  ) => void
  play: () => void
  pause: () => void
  resume: () => void
  destroy: () => void
  addListener: (
    event: string,
    callback: (event?: { data?: Record<string, unknown> }) => void,
  ) => void
  removeListener: (
    event: string,
    callback?: (event?: { data?: Record<string, unknown> }) => void,
  ) => void
}

export type SpotifyIFrameAPI = {
  createController: (
    element: HTMLElement,
    options: {
      uri?: string
      url?: string
      width?: number | string
      height?: number | string
      theme?: 'dark'
    },
    callback: (controller: SpotifyEmbedController) => void,
  ) => void
}

type SpotifyIFrameWindow = Window & {
  onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void
  __melofuseSpotifyIFrameAPI?: SpotifyIFrameAPI
  __melofuseSpotifyIFrameAPIPromise?: Promise<SpotifyIFrameAPI>
}

export function trackEmbedEntity(trackId: string): string {
  return `spotify:track:${trackId}`
}

export function playlistEmbedSrc(id: string): string {
  return `https://open.spotify.com/embed/playlist/${encodeURIComponent(id)}?utm_source=generator&theme=0`
}

export function createSpotifyEmbedController(
  api: SpotifyIFrameAPI,
  element: HTMLElement,
  options: {
    uri?: string
    url?: string
    width?: number | string
    height?: number | string
    theme?: 'dark'
  },
): Promise<SpotifyEmbedController> {
  return new Promise((resolve, reject) => {
    try {
      api.createController(element, options, resolve)
    } catch (error) {
      reject(error)
    }
  })
}

function findApiScript(): HTMLScriptElement | null {
  return document.querySelector<HTMLScriptElement>(
    `script[src="${SPOTIFY_IFRAME_API_SRC}"]`,
  )
}

// Spotify's loader refuses to run twice: with its script already in the page, only a reload fetches the API again.
export function isSpotifyIFrameAPIStuck(): boolean {
  const win = window as SpotifyIFrameWindow
  return !win.__melofuseSpotifyIFrameAPI && findApiScript() !== null
}

export function loadSpotifyIFrameAPI(
  timeoutMs = IFRAME_API_TIMEOUT_MS,
): Promise<SpotifyIFrameAPI> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Spotify iFrame API requires a browser.'))
  }

  const win = window as SpotifyIFrameWindow
  if (win.__melofuseSpotifyIFrameAPI) {
    return Promise.resolve(win.__melofuseSpotifyIFrameAPI)
  }
  if (win.__melofuseSpotifyIFrameAPIPromise) {
    return win.__melofuseSpotifyIFrameAPIPromise
  }

  win.__melofuseSpotifyIFrameAPIPromise = new Promise<SpotifyIFrameAPI>(
    (resolve, reject) => {
      let settled = false

      const timeout = window.setTimeout(() => {
        fail(new Error('Timed out loading the Spotify iFrame API.'))
      }, timeoutMs)

      function finish(api: SpotifyIFrameAPI) {
        win.__melofuseSpotifyIFrameAPI = api
        if (settled) {
          return
        }
        settled = true
        window.clearTimeout(timeout)
        resolve(api)
      }

      function fail(error: Error) {
        if (settled) {
          return
        }
        settled = true
        window.clearTimeout(timeout)
        win.__melofuseSpotifyIFrameAPIPromise = undefined
        reject(error)
      }

      const previous = win.onSpotifyIframeApiReady
      win.onSpotifyIframeApiReady = (api) => {
        previous?.(api)
        finish(api)
      }

      if (!findApiScript()) {
        const script = document.createElement('script')
        script.src = SPOTIFY_IFRAME_API_SRC
        script.async = true
        script.onerror = () => {
          script.remove()
          fail(new Error('Failed to load the Spotify iFrame API script.'))
        }
        document.body.appendChild(script)
      }
    },
  )

  return win.__melofuseSpotifyIFrameAPIPromise
}

export function resetSpotifyIFrameAPIForTests() {
  if (typeof window === 'undefined') {
    return
  }
  const win = window as SpotifyIFrameWindow
  delete win.__melofuseSpotifyIFrameAPI
  delete win.__melofuseSpotifyIFrameAPIPromise
  delete win.onSpotifyIframeApiReady
}
