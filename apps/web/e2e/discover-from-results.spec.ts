import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockGenerationStream,
  mockGenres,
  mockGuestSession,
  mockRecipeArtwork,
} from './fixtures/api-mocks'
import { guestJazzPlaylist, jazzPreview, jazzTracks } from './fixtures/playlists'

const playlist = { ...guestJazzPlaylist, tracks: jazzTracks }
const preview = jazzPreview({ playlist: { ...jazzPreview().playlist!, tracks: jazzTracks } })

async function mockCatalog(page: Page) {
  await mockEmptyLibrary(page)
  await mockRecipeArtwork(page)
  await mockGenres(page)
}

function recordGenerations(page: Page): string[] {
  const paths: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (request.method() === 'POST' && /\/api\/(previews|generate)\//.test(pathname)) {
      paths.push(pathname)
    }
  })
  return paths
}

async function generateMix(
  page: Page,
  url: string,
  result: unknown,
): Promise<void> {
  const stream = mockGenerationStream(page, url, [{ type: 'result', playlist: result }])
  await page.goto('/create/mix')
  await page.getByRole('radio', { name: 'Genres' }).check({ force: true })
  await page.getByRole('button', { name: /Jazz/ }).click()
  await page.getByRole('button', { name: 'Create playlist' }).click()
  stream.release()
  await expect(page.getByRole('button', { name: /^More actions for/ })).toHaveCount(3)
}

function trigger(page: Page, song: string): Locator {
  return page.getByRole('button', { name: new RegExp(`^More actions for ${song}`) })
}

async function isFullyReachable(item: Locator): Promise<boolean> {
  return item.evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect()
    const inside =
      left >= 0 && top >= 0 && right <= window.innerWidth && bottom <= window.innerHeight
    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
    return inside && element.contains(hit)
  })
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

async function generateSadeDiscover(page: Page): Promise<void> {
  await page.route(/\/api\/artists\/search/, (route) =>
    route.fulfill({ json: { artists: [{ id: 'sade', name: 'Sade' }] } }),
  )
  const stream = mockGenerationStream(page, '**/api/previews/discover', [
    {
      type: 'result',
      playlist: {
        ...preview,
        playlist: {
          ...preview.playlist,
          generation: {
            version: 2,
            exclusions: { artists: [], tracks: [] },
            targetDurationMinutes: null,
            kind: 'discover_artist',
            targetTrackCount: 30,
            seed: { id: 'sade', name: 'Sade' },
            filters: preview.playlist!.generation.filters,
            popularity: 'balanced',
            orderMode: 'random',
          },
        },
      },
    },
  ])
  await page.goto('/create/discover')
  await page.getByRole('combobox').fill('sade')
  await page.getByRole('option', { name: 'Sade' }).click()
  await page.getByRole('button', { name: 'Create playlist' }).click()
  stream.release()
  await expect(page.getByRole('button', { name: /^More actions for/ })).toHaveCount(3)
}

async function fitsViewport(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
}

test.describe('Discover from a result', () => {
  test('goes from a Mix preview to Discover and back without generating', async ({ page }) => {
    await mockAuthenticatedSession(page)
    await mockCatalog(page)
    const generations = recordGenerations(page)
    await generateMix(page, '**/api/previews/mix', preview)

    await trigger(page, 'So What').click()
    await page.getByRole('menuitem', { name: 'Discover from John Coltrane' }).click()

    await expect(page.getByRole('group', { name: /John Coltrane/ })).toBeFocused()
    await expect(page).toHaveURL(/\/create\/discover$/)
    await page.getByRole('link', { name: 'Back to your Mix' }).click()
    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /^More actions for/ })).toHaveCount(3)

    await trigger(page, 'So What').click()
    await page.getByRole('menuitem', { name: 'Discover from this song' }).click()
    await expect(page.getByRole('group', { name: /So What/ })).toBeFocused()
    await page.goBack()
    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
    expect(generations).toEqual(['/api/previews/mix'])
  })

  test('keeps a Discover preview visible until the replacement is confirmed', async ({
    page,
  }) => {
    await mockAuthenticatedSession(page)
    await mockCatalog(page)
    const generations = recordGenerations(page)
    await generateSadeDiscover(page)

    await trigger(page, 'Second Light').click()
    await page.getByRole('menuitem', { name: 'Discover from this song' }).click()

    await expect(page.getByRole('group', { name: /Second Light/ })).toBeFocused()
    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Create again' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Replace your unsaved playlist?')
    await dialog.getByRole('button', { name: 'Keep playlist' }).click()
    expect(generations).toHaveLength(1)

    await page.getByRole('button', { name: 'Create again' }).click()
    await dialog.getByRole('button', { name: 'Replace playlist' }).click()
    await expect.poll(() => generations).toHaveLength(2)
  })

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 740 },
  ]) {
    test(`keeps the result in place and groups the form at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await mockAuthenticatedSession(page)
      await mockCatalog(page)
      await generateSadeDiscover(page)
      const result = page
        .locator('section')
        .filter({ has: trigger(page, 'Second Light') })
        .first()
      const collapsedWidth = (await boxOf(result)).width

      await trigger(page, 'Second Light').click()
      await page.getByRole('menuitem', { name: 'Discover from Miles Davis' }).click()

      const chip = page.getByRole('group', { name: /Miles Davis/ })
      await expect(chip).toBeFocused()
      await expect(chip).toBeInViewport()
      expect((await boxOf(result)).width).toBe(collapsedWidth)

      const board = page.locator('.creation-board').filter({ has: chip })
      const recipe = page.getByRole('region', { name: 'Your recipe' })
      const submit = page.getByRole('button', { name: 'Create again' })
      const boardBox = await boxOf(board)
      const recipeBox = await boxOf(recipe)
      const submitBox = await boxOf(submit)
      expect(boardBox.y).toBeGreaterThanOrEqual(
        (await boxOf(result)).y + (await boxOf(result)).height,
      )
      if (viewport.width >= 1024) {
        expect(recipeBox.x).toBeGreaterThan(boardBox.x + boardBox.width)
        expect(Math.abs(recipeBox.y - boardBox.y)).toBeLessThan(40)
      } else {
        const gap = recipeBox.y - (boardBox.y + boardBox.height)
        expect(gap).toBeGreaterThanOrEqual(0)
        expect(gap).toBeLessThanOrEqual(48)
      }
      expect(submitBox.x).toBeGreaterThanOrEqual(recipeBox.x)
      expect(submitBox.y + submitBox.height).toBeLessThanOrEqual(recipeBox.y + recipeBox.height)
      expect(await fitsViewport(page)).toBe(true)

      const toggle = page.getByRole('button', { name: /Hide settings/ })
      await toggle.click()
      await page.getByRole('button', { name: 'Try different settings' }).click()

      const reopened = page.locator('form')
      await expect(reopened).toBeFocused()
      const pinnedHeader = viewport.width >= 1024 ? 0 : (await boxOf(page.locator('.app-rack'))).height
      await expect
        .poll(async () => {
          const isAtPageEnd = await page.evaluate(
            () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1,
          )
          return isAtPageEnd || (await boxOf(reopened)).y <= Math.max(100, pinnedHeader + 16)
        })
        .toBe(true)
      await expect(page.locator('.creation-board .board-search')).toBeInViewport({ ratio: 1 })
      expect((await boxOf(reopened)).y).toBeGreaterThanOrEqual(pinnedHeader)
    })
  }

  test('works in Guest Mode on a 390px screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 740 })
    await mockGuestSession(page)
    await mockCatalog(page)
    const generations = recordGenerations(page)
    await generateMix(page, '**/api/generate/mix', playlist)
    expect(await fitsViewport(page)).toBe(true)

    const last = trigger(page, 'Third Room')
    await last.evaluate((element) => element.scrollIntoView({ block: 'end' }))
    await last.press('Enter')
    const items = page.getByRole('menuitem')
    await expect(items).toHaveCount(3)
    for (const item of await items.all()) {
      await expect.poll(() => isFullyReachable(item)).toBe(true)
    }
    await page.keyboard.press('Tab')
    await expect(page.getByRole('menu')).toHaveCount(0)
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true)
    await expect(last).not.toBeFocused()

    await last.click()
    await page.getByRole('menuitem', { name: 'Discover from Miles Davis' }).click()

    await expect(page.getByRole('group', { name: /Miles Davis/ })).toBeFocused()
    await expect(page.getByRole('group', { name: /Miles Davis/ })).toBeInViewport()
    expect(await fitsViewport(page)).toBe(true)
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await expect(page.getByRole('dialog')).toContainText(
      'Your Mix is only available in this tab.',
    )
    await page.getByRole('button', { name: 'Keep playlist' }).click()
    expect(generations).toEqual(['/api/generate/mix'])
  })
})
