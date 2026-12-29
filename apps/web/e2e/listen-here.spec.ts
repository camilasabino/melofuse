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

const listedTracks = Array.from({ length: 24 }, (_, index) => {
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
      var onReady = function () {}
      callback({
        loadEntity: function (uri) {
          record('load')(uri)
          onReady({})
        },
        loadUri: record('loadUri'),
        play: record('play'),
        pause: record('pause'),
        resume: record('resume'),
        destroy: function () {},
        addListener: function (event, listener) {
          if (event === 'playback_update') { listeners.push(listener) }
          if (event === 'ready') {
            onReady = listener
            setTimeout(function () { onReady({}) }, 0)
          }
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
      await page.getByRole('button', { name: 'Create playlist' }).click()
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

  for (const { width, height } of [
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ]) {
    test(`lies down as a full-width bar past the deck and stands up again at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      mockGenerationStream(page, '**/api/previews/mix', [
        generationProgress,
        { type: 'result', playlist: preview },
      ]).release()
      await page.goto('/create/mix')
      await page
        .getByRole('group', { name: 'Artists or genres' })
        .getByText('Genres', { exact: true })
        .click()
      await page.getByRole('button', { name: /Jazz/ }).click()
      await page.getByRole('button', { name: 'Create playlist' }).click()
      await page.getByRole('button', { name: /^Play.*Listed song 3/ }).click()
      await report(page, 2, 700)
      const commands = await embedCommands(page)
      const host = await page.locator('[data-spotify-embed-host] > *').elementHandle()

      const measure = () =>
        page.evaluate(() => {
          const box = (selector: string) =>
            document.querySelector(selector)!.getBoundingClientRect()
          const deck = box('[data-player-deck]')
          return {
            height: Math.round(deck.height),
            spansList: Math.abs(deck.width - box('.track-sheet').width) <= 2,
            listTop: Math.round(box('.track-sheet').top + scrollY),
          }
        })
      await expect
        .poll(() =>
          page.evaluate(() =>
            document
              .getAnimations()
              .filter((animation) => (animation as CSSAnimation).animationName === 'fade-up').length,
          ),
        )
        .toBe(0)
      await page.evaluate(() => scrollTo(0, 0))
      await expect.poll(async () => (await measure()).spansList).toBe(false)
      const resting = await measure()

      await page.evaluate(() => scrollTo(0, 600))
      await expect
        .poll(measure)
        .toEqual({ height: 80, spansList: true, listTop: resting.listTop })
      await expect(page.getByRole('button', { name: 'Next song' })).toBeInViewport({ ratio: 1 })

      await page.getByRole('button', { name: 'Edit title' }).focus()
      await expect
        .poll(() =>
          page.evaluate(() => {
            const { left, top, width: w, height: h } = document.activeElement!.getBoundingClientRect()
            return document.activeElement!.contains(document.elementFromPoint(left + w / 2, top + h / 2))
          }),
        )
        .toBe(true)

      await page.evaluate(() => scrollTo(0, 0))
      await expect.poll(measure).toEqual(resting)
      expect(await host!.evaluate((element) => element.isConnected)).toBe(true)
      expect(await embedCommands(page)).toEqual(commands)
    })
  }

  for (const width of [1180, 1280, 1440, 1920]) {
    test(`never lays a step button over the song counter at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      mockGenerationStream(page, '**/api/previews/mix', [
        generationProgress,
        { type: 'result', playlist: preview },
      ]).release()
      await page.goto('/create/mix?lang=es')
      await page.getByRole('radio', { name: 'Géneros' }).check({ force: true })
      await page.getByRole('button', { name: /Jazz/ }).click()
      await page.getByRole('button', { name: /^Crear/ }).click()
      await page.getByRole('button', { name: /Listed song 7(?!\d)/ }).first().click()

      const clearances = () =>
        page.evaluate(() => {
          const counter = [...document.querySelectorAll('[data-player-deck] p')].find(
            (element) => element.textContent === '7 de 24',
          )!
          const range = document.createRange()
          range.selectNodeContents(counter)
          const text = range.getBoundingClientRect()
          const middle = counter.parentElement!
          const previous = middle.previousElementSibling!.getBoundingClientRect()
          const next = middle.nextElementSibling!.getBoundingClientRect()
          const bar = middle.parentElement!.getBoundingClientRect()
          return Math.min(
            text.left - previous.right,
            next.left - text.right,
            previous.left - bar.left,
            bar.right - next.right,
          )
        })
      await expect.poll(clearances).toBeGreaterThanOrEqual(6)
      await page.evaluate(() => scrollTo(0, 600))
      await expect(page.locator('[data-player-deck][data-docked]')).toBeVisible()
      await expect.poll(clearances).toBeGreaterThanOrEqual(6)
    })
  }

  test('keeps the save panel beside the list or under it with its key docked at every width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    mockGenerationStream(page, '**/api/previews/mix', [
      generationProgress,
      { type: 'result', playlist: preview },
    ]).release()
    await page.goto('/create/mix')
    await page
      .getByRole('group', { name: 'Artists or genres' })
      .getByText('Genres', { exact: true })
      .click()
    await page.getByRole('button', { name: /Jazz/ }).click()
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await expect(page.locator('.track-sheet')).toBeVisible()

    const layout = () =>
      page.evaluate(() => {
        const box = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect()
        const panel = box('.fuselist-keep')
        const list = box('.track-sheet')
        const dock = document.querySelector('[data-action-dock="compact"]')
        const content = box('#main-content')
        return {
          panel:
            panel.left >= box('.fuselist-deck').right ? 'beside' : panel.top >= list.bottom ? 'below' : 'above',
          dockSpansContent: dock
            ? Math.abs(dock.getBoundingClientRect().left - content.left) <= 1 &&
              Math.abs(dock.getBoundingClientRect().right - content.right) <= 1
            : null,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })
    const below = { panel: 'below', dockSpansContent: true, overflow: 0 }
    const beside = { panel: 'beside', dockSpansContent: null, overflow: 0 }

    for (const [width, height, expected] of [
      [390, 844, below],
      [844, 390, below],
      [768, 1024, below],
      [900, 900, below],
      [901, 900, below],
      [1024, 768, below],
      [1100, 800, below],
      [1280, 800, beside],
      [1440, 900, beside],
      [1100, 800, below],
      [768, 1024, below],
    ] as const) {
      await page.setViewportSize({ width, height })
      await expect.poll(layout, { message: `${width}x${height}` }).toEqual(expected)
      await expect(page.getByRole('button', { name: 'Save to Spotify' })).toHaveCount(1)
      if (expected === below) {
        await expect(page.getByRole('button', { name: 'Save to Spotify' })).toBeInViewport({ ratio: 1 })
      }
    }
  })

  test('shows both sides and the first song without scrolling on a desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    mockGenerationStream(page, '**/api/previews/mix', [
      generationProgress,
      { type: 'result', playlist: preview },
    ]).release()
    await page.goto('/create/mix')
    await page
      .getByRole('group', { name: 'Artists or genres' })
      .getByText('Genres', { exact: true })
      .click()
    await page.getByRole('button', { name: /Jazz/ }).click()
    await page.getByRole('button', { name: 'Create playlist' }).click()

    await expect(page.getByRole('list', { name: 'Side A' }).getByRole('listitem')).toHaveCount(12)
    await expect(page.getByRole('button', { name: /Listed song 24/ }).first()).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Side B' })).toBeHidden()
    await page.evaluate(() => scrollTo(0, 0))
    await expect(page.getByText('Listed song 1', { exact: true })).toBeInViewport({ ratio: 1 })
  })

  test('turns to side B when playback gets there', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    mockGenerationStream(page, '**/api/previews/mix', [
      generationProgress,
      { type: 'result', playlist: preview },
    ]).release()
    await page.goto('/create/mix')
    await page
      .getByRole('group', { name: 'Artists or genres' })
      .getByText('Genres', { exact: true })
      .click()
    await page.getByRole('button', { name: /Jazz/ }).click()
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await page.getByRole('button', { name: 'Show all 12 songs' }).click()
    await page.getByRole('button', { name: /^Play.*Listed song 12/ }).click()
    await report(page, 11, 700)
    await expect(page.getByRole('button', { name: /Listed song 13/ })).toHaveCount(0)

    await report(page, 11, DURATION_MS)
    await report(page, 12, 700)

    await expect(page.getByRole('radio', { name: 'Side B' })).toBeChecked()
    await expect(page.getByRole('button', { name: /^Pause.*Listed song 13/ })).toBeVisible()
    expect((await embedCommands(page)).slice(-2)).toEqual([
      `load ${listedTracks[12].uri}`,
      'play',
    ])
  })

  test('plays on past the collapsed list and cues the same song after leaving', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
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
    await page.getByRole('button', { name: 'Create playlist' }).click()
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
