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

const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqP9fDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

const [first, second, third] = jazzTracks
const preview = jazzPreview({
  playlist: {
    ...jazzPreview().playlist,
    tracks: [
      {
        ...first,
        name: 'A song title long enough to need truncation on every phone',
        albumImageUrl: 'https://i.scdn.co/image/first',
      },
      { ...second, albumImageUrl: 'https://i.scdn.co/image/second' },
      { ...third, albumImageUrl: null },
    ],
  },
})

const devices = [
  {
    id: 'tv',
    name: 'Living room television with a very long friendly name',
    type: 'TV',
    isActive: true,
    isRestricted: true,
  },
  { id: 'mac', name: 'Mac', type: 'Computer', isActive: false, isRestricted: false },
]

const COVER_SIZE_PX = 40

function hasHorizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
}

async function generateResult(page: Page) {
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
}

test.describe('Play on a device · Spotify Mode', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedSession(page)
    await mockGenres(page)
    await mockEmptyLibrary(page)
    await page.route('https://i.scdn.co/image/**', (route) =>
      route.fulfill({ contentType: 'image/png', body: PIXEL_PNG }),
    )
    await page.route('**/api/player/devices', (route) => route.fulfill({ json: { devices } }))
    await page.route('**/api/player/play', (route) => route.fulfill({ json: { ok: true } }))
    await page.route(`**/api/previews/${PREVIEW_ID}`, (route) =>
      route.fulfill({ json: previewState(null, { playlist: preview.playlist }) }),
    )
  })

  test('fits narrow screens, shows whole covers and remembers the choice after a reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await generateResult(page)

    await page.getByRole('tab', { name: 'Play on a device' }).click()
    await expect(page.getByLabel('Device', { exact: true })).toHaveValue('mac')
    await page.getByRole('button', { name: /^Play .*Second Light/ }).click()
    await expect(page.getByText('Sent to Mac. Control playback from Spotify.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Play .*Second Light.*Sent from here/ })).toBeVisible()

    const covers = page.getByRole('tabpanel').locator('ol button img')
    await expect(covers).toHaveCount(2)
    for (const cover of await covers.all()) {
      await expect(cover).toHaveCSS('object-fit', 'contain')
      const box = (await cover.boundingBox())!
      expect([box.width, box.height]).toEqual([COVER_SIZE_PX, COVER_SIZE_PX])
    }
    await expect(page.locator('[data-artwork-placeholder]')).toHaveCount(1)

    for (const width of [360, 320]) {
      await page.setViewportSize({ width, height: 740 })
      expect(await hasHorizontalOverflow(page)).toBe(false)
    }

    await page.getByRole('button', { name: 'Edit songs' }).click()
    expect(await hasHorizontalOverflow(page)).toBe(false)

    await page.reload()
    await expect(page.getByRole('tab', { name: 'Play on a device' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByLabel('Device', { exact: true })).toHaveValue('mac')
  })

  for (const viewport of [
    { name: 'desktop', width: 1280, height: 720 },
    { name: 'mobile', width: 360, height: 640 },
  ]) {
    test(`keeps the result of a send in view on ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await generateResult(page)
      await page.getByRole('tab', { name: 'Play on a device' }).click()
      await expect(page.getByLabel('Device', { exact: true })).toHaveValue('mac')

      await page.getByRole('button', { name: 'Play all' }).click()

      const sent = page.getByRole('status').filter({ hasText: 'Sent to Mac.' })
      await expect(sent).toBeInViewport({ ratio: 1 })
      const sentBox = (await sent.boundingBox())!
      const listBox = (await page.getByRole('tabpanel').locator('ol').boundingBox())!
      expect(sentBox.y + sentBox.height).toBeLessThanOrEqual(listBox.y)

      await page.route('**/api/player/play', (route) =>
        route.fulfill({
          status: 403,
          json: { statusCode: 403, code: 'PLAYBACK_RESTRICTED', message: 'refused' },
        }),
      )
      const lastRow = page.getByRole('button', { name: /^Play\s*3/ })
      await lastRow.scrollIntoViewIfNeeded()
      await lastRow.click()

      await expect(page.getByRole('button', { name: 'Try again' })).toBeInViewport({ ratio: 1 })
      await expect(page.getByRole('status').filter({ hasText: 'Try again' })).toBeInViewport()
    })
  }
})
