import type { Page } from '@playwright/test'
import { mockAuthenticatedSession, mockEmptyLibrary } from './fixtures/api-mocks'
import {
  mockSavedCreations,
  mockUnsavedPreview,
  mockUsageStats,
  savedCreations,
} from './fixtures/saved-creations'
import { expect, test } from './fixtures/test'

const PHONE = { width: 390, height: 844 }
const MAX_STRIP_HEIGHT = 96
const CASSETTE_RATIO = 1000 / 638

async function expectContained(page: Page) {
  const overflow = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement
    const spilled = [...document.querySelectorAll('.shelf > li *')].filter((node) => {
      const shelf = node.closest('.shelf')
      return (
        !node.closest('svg') &&
        shelf !== null &&
        node.getBoundingClientRect().right > shelf.getBoundingClientRect().right + 1
      )
    })
    return { page: scrollWidth - clientWidth, spilled: spilled.map((node) => node.outerHTML) }
  })
  expect(overflow.page).toBeLessThanOrEqual(1)
  expect(overflow.spilled).toEqual([])
}

test.beforeEach(async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockSavedCreations(page)
  await mockUsageStats(page)
})

test.describe('on a phone', () => {
  test.use({ viewport: PHONE })

  test('Home shows unfinished work and the three cassettes whole without scrolling', async ({
    page,
  }) => {
    await mockUnsavedPreview(page)
    await page.goto('/create')

    const strip = page.getByRole('region', { name: 'Resume your playlist' })
    await expect(strip).toContainText('Expires in 26 min')
    await expect(strip.getByRole('button', { name: 'Resume' })).toBeVisible()
    const stripBox = await strip.boundingBox()
    expect(stripBox?.height).toBeLessThanOrEqual(MAX_STRIP_HEIGHT)

    const cassettes = page.getByRole('list', { name: 'Ways to create' }).locator('svg[data-label]')
    await expect(cassettes).toHaveCount(3)
    for (const box of await Promise.all(
      (await cassettes.all()).map((cassette) =>
        cassette.evaluate((svg) => {
          const frame = svg.parentElement?.parentElement?.getBoundingClientRect()
          const art = svg.getBoundingClientRect()
          return { ratio: art.width / art.height, cropped: (frame?.height ?? 0) < art.height - 1 }
        }),
      ),
    )) {
      expect(box.ratio).toBeCloseTo(CASSETTE_RATIO, 1)
      expect(box.cropped).toBe(false)
    }
    const last = await cassettes.last().boundingBox()
    expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(PHONE.height)
  })

  test('Library leads the open case with Reuse', async ({ page }) => {
    await page.goto('/library')
    await expect(page.getByRole('link', { name: /Reuse recipe for/ })).toHaveCount(0)

    await page
      .getByRole('button', { name: 'View recipe for Late night synthwave' })
      .click()
    const tapeCase = page.getByRole('region', { name: /Late night synthwave/ })
    await expect(tapeCase.getByRole('link').first()).toHaveText('Reuse recipe')
    await tapeCase.getByRole('link', { name: /Reuse recipe for/ }).click()

    await expect(page).toHaveURL(/\/create\/discover\?reuse=saved-2/)
  })
})

test('Home opens the chosen creation in its Library spine, without asking Spotify', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(new URL(request.url()).hostname))
  await page.goto('/create')

  const recent = page.getByRole('region', { name: 'Recently saved' })
  await expect(recent.getByRole('listitem')).toHaveCount(savedCreations.length)
  await recent.getByRole('link', { name: /Late night synthwave/ }).click()

  await expect(page).toHaveURL(/\/library$/)
  const cases = page.locator('#main-content').getByRole('region', { name: /Hide recipe for/ })
  await expect(cases).toHaveCount(1)
  await expect(cases).toHaveAccessibleName(/Late night synthwave/)
  await expect(cases.getByRole('link', { name: 'Open in Spotify' })).toBeVisible()
  await expect(cases.getByRole('button', { name: 'Copy link' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('button', { name: /View recipe for/ })).toHaveCount(
    savedCreations.length,
  )
  expect(requests.filter((host) => /spotify|scdn/.test(host))).toEqual([])
})

test('a short page does not scroll under the pinned header', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await mockEmptyLibrary(page)
  await page.goto('/library')
  await expect(page.getByRole('heading', { name: 'No saved recipes yet' })).toBeVisible()

  const spare = await page.evaluate(
    () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
  )
  expect(spare).toBe(0)
})

test('a ghost button lines up with the face of the key beside it', async ({ page }) => {
  await page.goto('/library')
  await page.getByRole('button', { name: 'Select', exact: true }).click()
  await page.locator('.tape-spine').first().click()

  const ghost = await page.getByRole('button', { name: /^Remove 1 from Melofuse/ }).boundingBox()
  const key = await page.getByRole('button', { name: /^Remove 1 from Spotify/ }).boundingBox()
  expect(ghost?.y).toBeCloseTo(key?.y ?? 0, 0)
  expect(ghost?.height).toBeCloseTo(key?.height ?? 0, 0)
})

for (const language of ['es', 'pt']) {
  test(`Home, Library and Stats fit 320 px in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await mockUnsavedPreview(page)

    await page.goto(`/create?lang=${language}`)
    await expect(page.locator('.resume-strip')).toBeVisible()
    await expect(page.locator('.shelf > li')).toHaveCount(savedCreations.length)
    await expectContained(page)

    await page.goto(`/library?lang=${language}`)
    await page.locator('.spine-toggle').first().click()
    await expect(page.locator('.fact-rows')).toBeVisible()
    await expectContained(page)

    await page.goto(`/stats?lang=${language}`)
    await expect(page.locator('.level-meter').first()).toBeVisible()
    await expectContained(page)
  })
}
