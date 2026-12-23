import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockGenerationStream,
  mockGenres,
} from './fixtures/api-mocks'
import {
  generationProgress,
  jazzPreview,
  jazzTracks,
  PREVIEW_ID,
  previewState,
} from './fixtures/playlists'

const DURATION_MS = 30_000

const listedTracks = Array.from({ length: 12 }, (_, index) => {
  const id = `listed${String(index + 1).padStart(16, '0')}`
  return {
    ...jazzTracks[0],
    id,
    name: `Listed song ${index + 1}`,
    uri: `spotify:track:${id}`,
    externalUrl: `https://open.spotify.com/track/${id}`,
  }
})

const preview = jazzPreview({
  playlist: { ...jazzPreview().playlist, tracks: listedTracks },
})

const CONTROLLABLE_EMBED_STUB = `
(function () {
  var listeners = []
  window.embedCommands = []
  window.emitPlayback = function (data) {
    listeners.forEach(function (listener) { listener({ data: data }) })
  }
  function record(command) {
    return function (value) { window.embedCommands.push(value ? command + ' ' + value : command) }
  }
  window.onSpotifyIframeApiReady({
    createController: function (element, options, callback) {
      callback({
        loadEntity: record('load'),
        loadUri: record('loadUri'),
        play: record('play'),
        pause: record('pause'),
        resume: record('resume'),
        destroy: function () {},
        addListener: function (event, listener) {
          if (event === 'playback_update') { listeners.push(listener) }
        },
        removeListener: function (event, listener) {
          listeners = listeners.filter(function (other) { return other !== listener })
        },
      })
    },
  })
})();
`

async function report(page: Page, index: number, position: number) {
  await page.evaluate(
    (data) => (window as unknown as { emitPlayback: (value: unknown) => void }).emitPlayback(data),
    {
      playingURI: listedTracks[index].uri,
      isPaused: false,
      isBuffering: false,
      position,
      duration: DURATION_MS,
    },
  )
}

function embedCommands(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { embedCommands: string[] }).embedCommands)
}

const MINIMUM_PLAYER_WIDTH_PX = 280

test.describe('Listen here continuity', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedSession(page)
    await mockGenres(page)
    await mockEmptyLibrary(page)
    await page.route('https://open.spotify.com/embed/iframe-api/**', (route) =>
      route.fulfill({ contentType: 'application/javascript', body: CONTROLLABLE_EMBED_STUB }),
    )
    await page.route(`**/api/previews/${PREVIEW_ID}`, (route) =>
      route.fulfill({ json: previewState(null, { playlist: preview.playlist }) }),
    )
  })

  for (const width of [390, 320]) {
    test(`keeps the player whole and below the tabs while the list scrolls at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      const stream = mockGenerationStream(page, '**/api/previews/mix', [
        generationProgress,
        { type: 'result', playlist: preview },
      ])
      stream.release()
      await page.goto('/create/mix')
      await page
        .getByRole('group', { name: 'Artists or genres' })
        .getByText('Genres', { exact: true })
        .click()
      await page.getByRole('button', { name: /Jazz/ }).click()
      await page.getByRole('button', { name: 'Create Fuselist' }).click()
      await page.getByRole('button', { name: /Show all 12 songs/ }).click()
      await page.getByRole('button', { name: /^Play.*Listed song 12/ }).evaluate((row) => {
        row.scrollIntoView({ block: 'center' })
      })

      await expect
        .poll(() =>
          page.evaluate(() => {
            const tabs = document.querySelector('header nav') as HTMLElement
            const header = document.querySelector('header') as HTMLElement
            const player = document.querySelector('[data-player-deck]') as HTMLElement
            return {
              tabsTop: Math.round(tabs.getBoundingClientRect().top),
              gap: Math.round(player.getBoundingClientRect().top - header.getBoundingClientRect().bottom),
            }
          }),
        )
        .toEqual({ tabsTop: 0, gap: 0 })
      const deck = await page.locator('[data-player-deck]').boundingBox()
      expect(deck!.width).toBeGreaterThanOrEqual(MINIMUM_PLAYER_WIDTH_PX)
    })
  }

  test('plays on past the collapsed list and cues the same song after leaving', async ({ page }) => {
    const stream = mockGenerationStream(page, '**/api/previews/mix', [
      generationProgress,
      { type: 'result', playlist: preview },
    ])
    await page.goto('/create/mix')
    await page
      .getByRole('group', { name: 'Artists or genres' })
      .getByText('Genres', { exact: true })
      .click()
    await page.getByRole('button', { name: /Jazz/ }).click()
    await page.getByRole('button', { name: 'Create Fuselist' }).click()
    stream.release()

    await page.getByRole('button', { name: /^Play.*Listed song 10/ }).click()
    await report(page, 9, 700)
    await expect(page.getByRole('button', { name: /^Pause.*Listed song 10/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Listed song 11/ })).toBeHidden()

    await report(page, 9, DURATION_MS)
    await report(page, 10, 700)

    await expect(page.getByRole('button', { name: /^Pause.*Listed song 11/ })).toBeVisible()
    expect(await embedCommands(page)).toEqual([
      `load ${listedTracks[9].uri}`,
      'play',
      `load ${listedTracks[10].uri}`,
      'play',
    ])

    await page.getByRole('link', { name: 'Discover', exact: true }).first().click()
    await expect(page.getByRole('tabpanel', { name: 'Listen here' })).toBeHidden()
    await page.getByRole('link', { name: 'Mix', exact: true }).first().click()

    const cued = page.getByRole('button', { name: /^Play.*Listed song 11/ })
    await expect(cued).toHaveAttribute('aria-current', 'true')
    await expect(page.getByRole('button', { name: /^Pause/ })).toHaveCount(0)
    expect(await embedCommands(page)).toHaveLength(4)
  })
})
