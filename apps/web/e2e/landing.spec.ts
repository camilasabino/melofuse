import type { Locator, Page } from '@playwright/test'
import { mockGuestSession } from './fixtures/api-mocks'
import { expect, test } from './fixtures/test'

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
] as const

const LOCALES = ['en', 'es', 'pt'] as const

const ways = (page: Page) => page.locator('.landing-ways')
const tab = (page: Page, way: string) => ways(page).locator(`[role="tab"][data-way="${way}"]`)
const pane = (page: Page, way: string) => ways(page).locator(`[role="tabpanel"][data-way="${way}"]`)

async function openLanding(page: Page, locale = 'en') {
  await page.addInitScript((code) => localStorage.setItem('melofuse.locale', code), locale)
  await mockGuestSession(page)
  await page.goto('/')
  await expect(page.locator('.landing-keys').first().getByRole('link')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

async function expectWholeInside(page: Page, drawing: Locator) {
  const box = (await drawing.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width)
}

const overflowsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)

const clippedLabels = (page: Page) =>
  page.locator('[data-part="writing"]:visible').evaluateAll((labels) =>
    labels
      .filter((label) => label.scrollHeight > label.clientHeight + 1 || label.scrollWidth > label.clientWidth + 1)
      .map((label) => label.textContent),
  )

for (const { name, width, height } of VIEWPORTS) {
  test.describe(`Landing on ${name}`, () => {
    test.use({ viewport: { width, height } })

    test('shows whole cassettes and never scrolls sideways', async ({ page }) => {
      await openLanding(page)

      await expectWholeInside(page, page.locator('.landing-hero svg').first())
      for (const way of ['mix', 'discover', 'ai']) {
        await tab(page, way).click()
        await expectWholeInside(page, pane(page, way).locator('.demo-case'))
        expect(await overflowsSideways(page)).toBe(false)
      }
      await tab(page, 'mix').click()
      await expectWholeInside(page, pane(page, 'mix').locator('.demo-object svg').first())
    })

    test('opens Mix first and changes only when asked, without moving the page', async ({
      page,
    }) => {
      await page.clock.install()
      await openLanding(page)

      await expect(pane(page, 'mix')).toBeVisible()
      await expect(pane(page, 'discover')).toBeHidden()
      await expect(pane(page, 'ai')).toBeHidden()

      const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight)
      const before = await pageHeight()
      await ways(page).scrollIntoViewIfNeeded()
      await page.clock.runFor(60_000)
      await expect(tab(page, 'mix')).toHaveAttribute('aria-selected', 'true')

      await tab(page, 'ai').click()
      await expect(pane(page, 'ai')).toBeVisible()
      await expect(pane(page, 'mix')).toBeHidden()
      expect(await pageHeight()).toBe(before)
    })
  })
}

test.describe('Landing on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('gives both entries the same width', async ({ page }) => {
    await openLanding(page)

    for (const keys of await page.locator('.landing-keys').all()) {
      const guest = (await keys.getByRole('link').boundingBox())!
      const spotify = (await keys.getByRole('button').boundingBox())!
      expect(guest.width).toBeCloseTo(spotify.width, 0)
      expect(guest.x).toBeCloseTo(spotify.x, 0)
      expect(guest.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('opens a demonstration with a tap', async ({ page }) => {
    await openLanding(page)

    await tab(page, 'discover').tap()

    await expect(pane(page, 'discover')).toBeVisible()
    await expect(pane(page, 'mix')).toBeHidden()
  })

  for (const locale of LOCALES) {
    test(`fits 320 px in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 720 })
      await openLanding(page, locale)

      for (const way of ['mix', 'discover', 'ai']) {
        await tab(page, way).click()
        expect(await overflowsSideways(page)).toBe(false)
        expect(await clippedLabels(page)).toEqual([])
      }
    })
  }
})

test('changes the demonstration with the keyboard and shows where the focus is', async ({
  page,
}) => {
  await openLanding(page)
  await tab(page, 'mix').focus()

  await page.keyboard.press('ArrowRight')

  await expect(tab(page, 'discover')).toBeFocused()
  await expect(pane(page, 'discover')).toBeVisible()
  expect(
    await tab(page, 'discover').evaluate((element) => getComputedStyle(element).outlineStyle),
  ).not.toBe('none')

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Go to Discover' })).toBeFocused()
})

test('previews the Discover song count without a control', async ({ page }) => {
  await openLanding(page)
  await tab(page, 'discover').click()

  const demo = pane(page, 'discover').locator('.demo-object')
  await expect(demo.getByText('How many songs', { exact: true })).toBeVisible()
  await expect(demo.getByText('10 songs')).toBeVisible()
  await expect(demo.locator('input')).toHaveCount(0)
})

test('shows every demonstration complete at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openLanding(page)

  for (const way of ['mix', 'discover', 'ai']) {
    await tab(page, way).click()
    const running = await pane(page, way).evaluate((element) =>
      element.getAnimations({ subtree: true }).map((animation) => animation.playState),
    )
    expect(running).toEqual([])
    const faded = await pane(page, way).evaluate((element) =>
      [...element.querySelectorAll('li, mark, .demo-heard')].filter(
        (part) => Number(getComputedStyle(part).opacity) < 1,
      ).length,
    )
    expect(faded).toBe(0)
  }
})
