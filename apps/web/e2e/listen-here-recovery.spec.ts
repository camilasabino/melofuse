import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockGenerationStream,
  mockGenres,
} from './fixtures/api-mocks'
import { generationProgress, jazzPreview, jazzTracks } from './fixtures/playlists'

const EMBED_PAGE = `<!doctype html><title>Embed</title><body>Embed<script>
  parent.postMessage({ type: 'ready' }, '*')
</script>`

const FRAME_API = `
window.embedCommands = []
window.onSpotifyIframeApiReady({
  createController: function (element, options, callback) {
    var onReady = function () {}
    var frame = document.createElement('iframe')
    frame.title = 'Embed'
    frame.width = '100%'
    frame.height = options.height
    element.replaceWith(frame)
    function show(uri) {
      delete frame.dataset.ready
      frame.src = 'https://open.spotify.com/embed/track/' + uri.split(':')[2]
    }
    function hear(event) {
      if (event.source === frame.contentWindow && event.data.type === 'ready') {
        frame.dataset.ready = 'true'
        onReady({})
      }
    }
    window.addEventListener('message', hear)
    show(options.uri)
    callback({
      loadEntity: show,
      play: function () { window.embedCommands.push('play') },
      pause: function () {},
      resume: function () {},
      destroy: function () {
        window.removeEventListener('message', hear)
        frame.remove()
      },
      addListener: function (event, listener) {
        if (event === 'ready') { onReady = listener }
      },
      removeListener: function () {},
    })
  },
})
`

type Exposure = { exposed: number; watched: number }

// Records every DOM state in which a frame that has not said "ready" is not fully covered.
async function watchForExposedFrames(page: Page) {
  await page.addInitScript(() => {
    const record: Exposure = { exposed: 0, watched: 0 }
    Object.assign(window, { exposure: record })
    new MutationObserver(() => {
      const frame = document.querySelector<HTMLIFrameElement>('[data-spotify-embed-host] iframe')
      if (!frame || frame.dataset.ready) {
        return
      }
      record.watched += 1
      const cover = document.querySelector('[data-embed-cover]')?.getBoundingClientRect()
      const box = frame.getBoundingClientRect()
      const isHidden =
        cover &&
        cover.left <= box.left &&
        cover.top <= box.top &&
        cover.right >= box.right &&
        cover.bottom >= box.bottom
      if (!isHidden) {
        record.exposed += 1
      }
    }).observe(document, { subtree: true, childList: true, attributes: true })
  })
}

function readExposure(page: Page): Promise<Exposure> {
  return page.evaluate(() => (window as unknown as { exposure: Exposure }).exposure)
}

async function openFuselist(page: Page) {
  const preview = jazzPreview({
    playlist: { ...jazzPreview().playlist, tracks: jazzTracks },
  })
  await mockAuthenticatedSession(page)
  await mockGenres(page)
  await mockEmptyLibrary(page)
  await page.route('https://open.spotify.com/embed/iframe-api/**', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: FRAME_API }),
  )
  mockGenerationStream(page, '**/api/previews/mix', [
    generationProgress,
    { type: 'result', playlist: preview },
  ]).release()
  await page.goto('/create/mix')
  await page.getByRole('radio', { name: 'Genres' }).check({ force: true })
  await page.getByRole('button', { name: /Jazz/ }).click()
  await page.getByRole('button', { name: 'Create playlist' }).click()
}

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
]) {
  test(`never shows the embed's error page and plays after a retry at ${width} px`, async ({ page }) => {
    let isSpotifyDown = true
    let requests = 0
    await page.route('https://open.spotify.com/embed/track/**', (route) => {
      requests += 1
      return isSpotifyDown
        ? route.fulfill({ status: 504, contentType: 'text/plain', body: 'upstream request timeout' })
        : route.fulfill({ contentType: 'text/html', body: EMBED_PAGE })
    })
    await page.setViewportSize({ width, height })
    await page.clock.install()
    await watchForExposedFrames(page)
    await openFuselist(page)
    const cover = page.locator('[data-embed-cover]')
    const deck = page.locator('[data-player-deck]')
    await expect.poll(() => requests).toBe(1)
    await expect(cover).toHaveAttribute('data-embed-cover', 'loading')
    isSpotifyDown = false
    await expect(async () => {
      await page.clock.runFor(1_000)
      await expect(cover).toHaveCount(0, { timeout: 100 })
    }).toPass()
    expect(requests).toBe(2)
    const restingHeight = (await deck.boundingBox())!.height

    isSpotifyDown = true
    await deck.getByRole('button', { name: 'Next song' }).click()
    await expect.poll(() => requests).toBe(3)
    await expect(cover).toHaveAttribute('data-embed-cover', 'loading')
    await expect(async () => {
      await page.clock.runFor(1_000)
      await expect(cover).toHaveAttribute('data-embed-cover', 'failed', { timeout: 100 })
    }).toPass()

    expect(requests).toBe(4)
    await expect(deck.locator('iframe')).toHaveCount(0)
    await expect(deck.getByText('2 of 3')).toBeVisible()
    expect((await deck.boundingBox())!.height).toBe(restingHeight)
    const retry = cover.getByRole('button', { name: 'Try again' })
    const open = cover.getByRole('link', { name: /^Open in Spotify/ })
    for (const action of [retry, open]) {
      const box = (await action.boundingBox())!
      const frame = (await cover.boundingBox())!
      expect(box.height).toBeGreaterThanOrEqual(44)
      expect(box.y).toBeGreaterThanOrEqual(frame.y)
      expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height)
      expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width)
    }

    isSpotifyDown = false
    await retry.click()

    await expect(deck.locator('iframe')).toBeVisible()
    await expect(cover).toHaveCount(0)
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { embedCommands: string[] }).embedCommands))
      .toEqual(['play'])
    const { exposed, watched } = await readExposure(page)
    expect(watched).toBeGreaterThan(0)
    expect(exposed).toBe(0)
  })
}
