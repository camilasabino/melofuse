import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockEmptyUsageStats,
  mockGuestSession,
} from './fixtures/api-mocks'

const RACK_VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
] as const
const TAB_VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 320, height: 640 },
] as const

const MINIMUM_CREATE_ACTION_WIDTH_PX = 184
const MAXIMUM_CREATE_DOCK_HEIGHT_PX = 88

const LOCALES = [
  {
    lang: 'en',
    menu: 'Main menu',
    tabs: ['Mix', 'Discover', 'Create with AI', 'Library'],
    account: 'Account menu: Camila',
  },
  {
    lang: 'es',
    menu: 'Menú principal',
    tabs: ['Mezclar', 'Descubrir', 'Crear con IA', 'Biblioteca'],
    account: 'Menú de cuenta: Camila',
  },
  {
    lang: 'pt',
    menu: 'Menu principal',
    tabs: ['Misturar', 'Descobrir', 'Criar com IA', 'Biblioteca'],
    account: 'Menu da conta: Camila',
  },
] as const

function mainMenu(page: Page) {
  return page.getByRole('navigation', { name: 'Main menu' })
}

async function overflowsSideways(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
}

async function openMix(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport)
  await mockAuthenticatedSession(page)
  await mockEmptyLibrary(page)
  await mockEmptyUsageStats(page)
  await page.goto('/create/mix')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

for (const viewport of RACK_VIEWPORTS) {
  test.describe(`Side rack at ${viewport.width} px`, () => {
    test('stays beside the content with every destination and the small lockup', async ({ page }) => {
      await openMix(page, viewport)

      const links = mainMenu(page).getByRole('link')
      await expect(links).toHaveCount(5)
      for (const name of ['Mix', 'Discover', 'Create with AI', 'Library', 'Stats']) {
        await expect(mainMenu(page).getByRole('link', { name, exact: true })).toBeVisible()
      }
      await expect(
        page.getByRole('link', { name: 'Melofuse home' }).locator('svg'),
      ).toHaveAttribute('data-cut', 'small')

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      const menu = await mainMenu(page).boundingBox()
      const main = await page.getByRole('main').boundingBox()
      expect(menu!.y).toBeGreaterThanOrEqual(0)
      expect(menu!.x + menu!.width).toBeLessThanOrEqual(main!.x)
      expect(await overflowsSideways(page)).toBe(false)
    })

    test('pulls out the current destination with its own ink and name', async ({ page }) => {
      await openMix(page, viewport)

      const current = mainMenu(page).locator('[aria-current="page"]')
      await expect(current).toHaveText('Mix')
      await expect(current).toHaveAttribute('data-way', 'mix')

      await mainMenu(page).getByRole('link', { name: 'Discover', exact: true }).click()

      await expect(current).toHaveText('Discover')
      await expect(current).toHaveAttribute('data-way', 'discover')
      const resting = mainMenu(page).getByRole('link', { name: 'Library', exact: true })
      await expect
        .poll(async () => {
          const [pulled, still] = await Promise.all([current.boundingBox(), resting.boundingBox()])
          return Math.round(pulled!.x - still!.x)
        })
        .toBe(24)
    })
  })
}

for (const viewport of TAB_VIEWPORTS) {
  test.describe(`Tabs at ${viewport.width} px`, () => {
    test('keeps the header pinned and leaves Stats inside Library', async ({ page }) => {
      await openMix(page, viewport)
      await expect(mainMenu(page).getByRole('link')).toHaveCount(4)

      const header = page.locator('.app-rack')
      const resting = (await header.boundingBox())!
      await page.evaluate(() => window.scrollTo(0, 600))
      await expect.poll(async () => (await header.boundingBox())!.y).toBe(0)
      expect((await header.boundingBox())!.height).toBe(resting.height)
      for (const control of [
        page.getByRole('button', { name: /^Account menu/ }),
        page.getByRole('button', { name: /^Language/ }),
      ]) {
        await expect(control).toBeInViewport({ ratio: 1 })
        await control.click()
        const menu = page.getByRole('menu')
        await expect(menu).toBeInViewport({ ratio: 1 })
        expect((await menu.boundingBox())!.y).toBeGreaterThanOrEqual(0)
        await page.keyboard.press('Escape')
      }

      await mainMenu(page).getByRole('link', { name: 'Library', exact: true }).click()
      const sections = page.getByRole('navigation', { name: 'Library sections' })
      await sections.getByRole('link', { name: 'Stats', exact: true }).click()

      await expect(page).toHaveURL(/\/stats$/)
      await expect(sections.getByRole('link', { name: 'Stats' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      await expect(
        mainMenu(page).getByRole('link', { name: 'Library', exact: true }),
      ).toHaveAttribute('aria-current', 'true')
      expect(await overflowsSideways(page)).toBe(false)
    })

    test('docks the main action without covering the focused control', async ({ page }) => {
      await openMix(page, viewport)

      const action = page.getByRole('button', { name: 'Create playlist' })
      const actionBox = await action.boundingBox()
      expect(actionBox!.width).toBeGreaterThanOrEqual(MINIMUM_CREATE_ACTION_WIDTH_PX)
      expect(actionBox!.y + actionBox!.height).toBeLessThanOrEqual(viewport.height)

      const dockBox = (await page.locator('[data-action-dock]').boundingBox())!
      expect(dockBox.height).toBeLessThanOrEqual(MAXIMUM_CREATE_DOCK_HEIGHT_PX)
      const dockTop = dockBox.y
      const footerLink = page.getByRole('link', { name: 'Privacy' })
      await footerLink.focus()
      await expect
        .poll(async () => {
          const box = await footerLink.boundingBox()
          return box!.y + box!.height
        })
        .toBeLessThanOrEqual(dockTop)
    })
  })
}

test.describe('Header at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  for (const { lang, menu, tabs, account } of LOCALES) {
    test(`keeps the four tabs and the brand readable in ${lang}`, async ({ page }) => {
      await mockAuthenticatedSession(page)
      await mockEmptyLibrary(page)
      await page.goto(`/create?lang=${lang}`)

      const links = page.getByRole('navigation', { name: menu }).getByRole('link')
      await expect(links).toHaveCount(tabs.length)
      for (const [index, name] of tabs.entries()) {
        const link = links.nth(index)
        await expect(link).toHaveAccessibleName(name)
        await expect(link).toBeVisible()
        const clipped = await link.evaluate((element) => element.scrollWidth > element.clientWidth)
        expect(clipped).toBe(false)
      }

      await expect(page.getByRole('button', { name: account })).toBeVisible()
      const brand = page.locator('header svg[data-cut="small"]').first()
      await expect(brand).toBeInViewport({ ratio: 1 })
      expect(await overflowsSideways(page)).toBe(false)
    })
  }

  test('keeps the Guest header inside the viewport', async ({ page }) => {
    await mockGuestSession(page)
    await page.goto('/create')

    await expect(mainMenu(page).getByRole('link')).toHaveCount(3)
    await expect(page.getByRole('button', { name: 'Connect Spotify' }).first()).toBeVisible()
    expect(await overflowsSideways(page)).toBe(false)
  })
})

test.describe('Brand on the landing', () => {
  for (const [width, cut, minimumMarkHeight] of [
    [1440, 'master', 40],
    [390, 'small', 20],
  ] as const) {
    test(`uses the ${cut} cut at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await mockGuestSession(page)
      await page.goto('/')

      const brand = page.getByRole('banner').locator('svg[data-cut]').filter({ visible: true })
      await expect(brand).toHaveCount(1)
      await expect(brand).toHaveAttribute('data-cut', cut)
      expect((await brand.boundingBox())!.height).toBeGreaterThanOrEqual(minimumMarkHeight)
    })
  }
})

const ISLAND_INSET_PX = 59

test.describe('Edge-to-edge phone', () => {
  for (const { name, path, guest } of [
    { name: 'app', path: '/create/mix', guest: false },
    { name: 'public', path: '/', guest: true },
  ]) {
    test(`keeps the ${name} header brand below the top safe area`, async ({ page }) => {
      await page.setViewportSize({ width: 393, height: 852 })
      if (guest) {
        await mockGuestSession(page)
      } else {
        await mockAuthenticatedSession(page)
      }
      await mockEmptyLibrary(page)
      await mockEmptyUsageStats(page)
      const devtools = await page.context().newCDPSession(page)
      await devtools.send('Emulation.setSafeAreaInsetsOverride', {
        insets: { top: ISLAND_INSET_PX },
      })
      await page.goto(path)

      const brand = page.locator('header').first().getByRole('link', { name: 'Melofuse' })
      await expect(brand).toBeVisible()
      expect((await brand.boundingBox())!.y).toBeGreaterThanOrEqual(ISLAND_INSET_PX)
    })
  }
})

test.describe('Navigation by keyboard', () => {
  test('reaches the destinations and the account menu with a visible focus ring', async ({
    page,
  }) => {
    await mockAuthenticatedSession(page)
    await mockEmptyLibrary(page)
    await page.goto('/create')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const stops: string[] = []
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press('Tab')
      const focused = page.locator(':focus')
      const label = await focused.evaluate(
        (element) => element.getAttribute('aria-label') ?? element.textContent?.trim() ?? '',
      )
      stops.push(label)
      const outline = await focused.evaluate((element) => getComputedStyle(element).outlineStyle)
      expect(outline).not.toBe('none')
      if (label.startsWith('Account menu')) {
        break
      }
    }
    expect(stops).toEqual([
      'Skip to content',
      'Melofuse home',
      'Mix',
      'Discover',
      'Create with AI',
      'Library',
      'Stats',
      'Account menu: Camila',
    ])

    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitemcheckbox', { name: /Save recipe to Library/ })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Account menu: Camila' })).toBeFocused()
  })

  test('reaches the pinned logo row with the keyboard on narrow screens', async ({
    page,
  }) => {
    await openMix(page, { width: 390, height: 844 })
    await page.evaluate(() => window.scrollTo(0, 600))

    await mainMenu(page).getByRole('link', { name: 'Mix', exact: true }).focus()
    await page.keyboard.press('Shift+Tab')

    await expect(page.getByRole('link', { name: 'Melofuse home' })).toBeFocused()
    await expect(page.getByRole('link', { name: 'Melofuse home' })).toBeInViewport({ ratio: 1 })
  })
})
