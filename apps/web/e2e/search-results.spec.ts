import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockGenres,
  mockRecipeArtwork,
} from './fixtures/api-mocks'

const ARTISTS = Array.from({ length: 10 }, (_, index) => ({
  id: `artist${index}`,
  name: `Sade ${index}`,
  imageUrl: null,
}))

const listbox = (page: Page) => page.getByRole('listbox', { name: 'Artist results' })
const scroller = (page: Page) => page.locator('.popover-face .overflow-y-auto')

async function openResults(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await mockAuthenticatedSession(page)
  await mockGenres(page, [])
  await mockRecipeArtwork(page)
  await page.route(/\/api\/artists\/similar/, (route) =>
    route.fulfill({ json: { artists: [], hasMore: false } }),
  )
  await page.route(/\/api\/artists\/search/, (route) =>
    route.fulfill({ json: { artists: ARTISTS } }),
  )
  await page.goto('/create/mix')
  await page.getByRole('combobox').fill('Sade')
  await expect(listbox(page)).toBeVisible()
  await scroller(page).scrollIntoViewIfNeeded()
}

/** The rows that look highlighted, as "3" (pointer) or "3 ring" (keyboard). */
function litRows(page: Page) {
  return page.locator('.popover-row').evaluateAll((rows) =>
    rows.flatMap((row, index) => {
      const style = getComputedStyle(row)
      if (style.backgroundColor === 'rgba(0, 0, 0, 0)') {
        return []
      }
      return [style.outlineStyle === 'none' ? `${index}` : `${index} ring`]
    }),
  )
}

async function pointAt(page: Page, x: number, y: number) {
  const box = (await scroller(page).boundingBox())!
  await page.mouse.move(box.x + (x < 0 ? box.width + x : x), box.y + (y < 0 ? box.height + y : y))
}

const scrollTop = (page: Page) => scroller(page).evaluate((node) => node.scrollTop)

test.describe('Search results highlight', () => {
  test('follows the pointer without ever scrolling the list', async ({ page }) => {
    await openResults(page)

    await pointAt(page, 80, -3)
    await expect.poll(() => litRows(page)).toEqual(['5'])
    await pointAt(page, 81, -3)
    expect(await scrollTop(page)).toBe(0)

    await pointAt(page, -20, 66)
    await expect.poll(() => litRows(page)).toEqual(['1'])

    await pointAt(page, 80, -1)
    await page.mouse.move(5, 5)
    await expect.poll(() => litRows(page)).toEqual([])
  })

  test('stays with the keyboard while the pointer rests on the list', async ({ page }) => {
    await openResults(page)
    await pointAt(page, 80, 22)
    await expect.poll(() => litRows(page)).toEqual(['0'])

    for (let row = 1; row <= 7; row += 1) {
      await page.keyboard.press('ArrowDown')
      await expect.poll(() => litRows(page)).toEqual([`${row} ring`])
    }
    expect(await scrollTop(page)).toBeGreaterThan(0)

    await pointAt(page, 90, 110)
    await expect.poll(async () => (await litRows(page)).join()).toMatch(/^\d$/)
  })

  test('stays under a resting pointer while the wheel scrolls', async ({ page }) => {
    await openResults(page)
    await pointAt(page, 80, 66)
    await expect.poll(() => litRows(page)).toEqual(['1'])

    await page.mouse.wheel(0, 88)
    await expect.poll(() => scrollTop(page)).toBe(88)
    await expect.poll(() => litRows(page)).toEqual(['3'])
  })

  test('shows no highlight when the results appear under a resting pointer', async ({ page }) => {
    await openResults(page)
    await pointAt(page, 80, 66)
    await expect.poll(() => litRows(page)).toEqual(['1'])

    await page.keyboard.press('Escape')
    await page.keyboard.press('ArrowDown')
    await expect(listbox(page)).toBeVisible()
    await expect.poll(() => litRows(page)).toEqual(['0 ring'])
  })
})
