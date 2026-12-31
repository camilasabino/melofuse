import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockGenres,
  mockRecipeArtwork,
} from './fixtures/api-mocks'

const NAMES = [
  'Sade',
  'Los Fabulosos Cadillacs',
  'Glass Harbour Orchestra of Montevideo',
  'Björk',
  'Земфира',
  '夜の海',
  'Erykah Badu',
  'Godspeed You! Black Emperor',
  'Maxwell',
  'Sofía Ñandú',
  'Low Tide',
  'Juana Molina',
]
const ARTISTS = NAMES.map((name, index) => ({ id: `artist${index}`, name, imageUrl: null }))
const GENRES = ['Indie Rock', 'Synthwave', 'Argentine Rock', 'Post-Punk', 'Bossa Nova'].map(
  (name) => ({ id: name.toLowerCase().replaceAll(' ', '-'), name }),
)

const locales = [
  { code: 'en', create: 'Create playlist', remove: /^Remove / },
  { code: 'es', create: 'Crear playlist', remove: /^Quitar / },
  { code: 'pt', create: 'Criar playlist', remove: /^Remover / },
] as const

const mixer = (page: Page) => page.locator('.mixer')
const channels = (page: Page) => mixer(page).getByRole('listitem')

async function openMix(page: Page, width: number, locale = 'en') {
  await page.setViewportSize({ width, height: 900 })
  await page.addInitScript((code) => localStorage.setItem('melofuse.locale', code), locale)
  await mockAuthenticatedSession(page)
  await mockGenres(page, GENRES)
  await mockRecipeArtwork(page)
  await page.route(/\/api\/artists\/similar/, (route) =>
    route.fulfill({ json: { artists: [], hasMore: false } }),
  )
  await page.goto('/create/mix')
}

async function pasteArtists(page: Page, count: number) {
  const artists = ARTISTS.slice(0, count)
  await page.route('**/api/artists/resolve', (route) =>
    route.fulfill({ json: { artists, unresolved: [] } }),
  )
  await page.locator('.creation-board button[aria-expanded]').click()
  const list = page.locator('.creation-board textarea')
  await list.fill(artists.map((artist) => artist.name).join('\n'))
  await page.locator('.creation-board').getByRole('button', { name: /^(Add artists|Agregar artistas|Adicionar artistas)$/ }).click()
  await expect(channels(page)).toHaveCount(count)
}

async function expectWholeNames(page: Page, names: readonly string[], remove: RegExp) {
  for (const [index, name] of names.entries()) {
    const channel = channels(page).nth(index)
    await expect(channel).toContainText(name)
    await expect(channel.getByRole('button', { name: remove })).toBeVisible()
  }
  const broken = await mixer(page).evaluate((root) =>
    [...root.querySelectorAll('.mixer-name')].flatMap((tag) => {
      const clipped = tag.scrollWidth > tag.clientWidth + 1
      const walker = document.createTreeWalker(tag, NodeFilter.SHOW_TEXT)
      const split: string[] = []
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const match of (node.textContent ?? '').matchAll(/\p{Script=Latin}+/gu)) {
          const range = document.createRange()
          range.setStart(node, match.index)
          range.setEnd(node, match.index + match[0].length)
          const lines = new Set([...range.getClientRects()].map((box) => Math.round(box.top)))
          if (lines.size > 1) {
            split.push(match[0])
          }
        }
      }
      return clipped ? [tag.textContent, ...split] : split
    }),
  )
  expect(broken).toEqual([])
}

async function expectNoOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true)
}

async function isUpright(channel: Locator) {
  const box = (await channel.boundingBox())!
  return box.height > box.width
}

test.describe('Mixer', () => {
  for (const { code, create, remove } of locales) {
    test(`fits 12 artists and a compact dock at 320px in ${code}`, async ({ page }) => {
      await openMix(page, 320, code)
      const dock = page.locator('[data-action-dock]')
      expect((await dock.boundingBox())!.height).toBeLessThanOrEqual(88)

      await pasteArtists(page, 12)

      await expectWholeNames(page, NAMES, remove)
      await expectNoOverflow(page)
      expect((await dock.boundingBox())!.height).toBeLessThanOrEqual(76)
      const action = dock.getByRole('button', { name: create })
      expect(await action.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    })

    test(`fits 5 genres at 320px in ${code}`, async ({ page }) => {
      await openMix(page, 320, code)
      await page.getByRole('radio').nth(1).check({ force: true })
      for (const { name } of GENRES) {
        await page.getByRole('button', { name, exact: true }).first().click()
      }

      await expectWholeNames(
        page,
        GENRES.map((genre) => genre.name),
        remove,
      )
      await expectNoOverflow(page)
    })
  }

  for (const width of [640, 768, 1024, 1200, 1280, 1440]) {
    test(`never breaks a word of five artists at ${width}px`, async ({ page }) => {
      await openMix(page, width)
      await pasteArtists(page, 5)

      await expectWholeNames(page, NAMES.slice(0, 5), /^Remove /)
      await expectNoOverflow(page)
    })
  }

  test('turns its channels sideways above five artists', async ({ page }) => {
    await openMix(page, 1440)
    await pasteArtists(page, 5)
    expect(await isUpright(channels(page).first())).toBe(true)

    await page.route(/\/api\/artists\/search/, (route) =>
      route.fulfill({ json: { artists: [ARTISTS[5]] } }),
    )
    await page.getByRole('combobox').fill(NAMES[5])
    await page.getByRole('option').first().click()

    await expect(channels(page)).toHaveCount(6)
    expect(await isUpright(channels(page).first())).toBe(false)
  })

  test('meets the level line at both ends of the fader', async ({ page }) => {
    await openMix(page, 1440)
    await pasteArtists(page, 3)
    const fader = page.getByRole('slider', { name: 'Songs per artist' })
    const box = (await fader.boundingBox())!
    const line = async () => {
      const line = (await mixer(page).locator('.mixer-line').boundingBox())!
      return line.y + line.height / 2
    }

    await fader.press('Home')
    await expect(fader).toHaveValue('1')
    expect(Math.abs((await line()) - (box.y + box.height - 17))).toBeLessThanOrEqual(2)

    await fader.press('End')
    await expect(fader).toHaveValue('16')
    expect(Math.abs((await line()) - (box.y + 17))).toBeLessThanOrEqual(2)
  })

  for (const { artists, max, upright } of [
    { artists: 1, max: '50', upright: true },
    { artists: 5, max: '10', upright: true },
    { artists: 12, max: '4', upright: false },
  ]) {
    test(`keeps the cap on both ends of a scale of ${max}`, async ({ page }) => {
      await openMix(page, 1440)
      await pasteArtists(page, artists)
      const fader = page.getByRole('slider', { name: 'Songs per artist' })
      const throwColumn = mixer(page).locator('.mixer-throw')
      const gaps = async () => {
        const grip = (await fader.boundingBox())!
        const track = (await throwColumn.locator('.fader-lamps').boundingBox())!
        const value = await fader.inputValue()
        const mark = (await throwColumn
          .locator('.fader-marks > span')
          .getByText(value, { exact: true })
          .boundingBox())!
        const [halfGrip, halfCap] = [18, 13]

        if (upright) {
          const cap = grip.y + (value === '1' ? grip.height - halfGrip : halfGrip)
          return [
            value === '1' ? cap - (track.y + track.height) : cap - halfCap - track.y,
            cap - (mark.y + mark.height / 2),
          ]
        }
        const cap = grip.x + (value === '1' ? halfGrip : grip.width - halfGrip)
        return [
          cap - (value === '1' ? track.x : track.x + track.width),
          cap - (mark.x + mark.width / 2),
        ]
      }

      for (const [key, value] of [
        ['Home', '1'],
        ['End', max],
      ]) {
        await fader.press(key)
        await expect(fader).toHaveValue(value)
        for (const gap of await gaps()) {
          expect(Math.abs(gap)).toBeLessThanOrEqual(2)
        }
      }
    })
  }

  test('mixes with the keyboard alone', async ({ page }) => {
    const posts: unknown[] = []
    page.on('request', (request) => {
      if (request.url().endsWith('/api/previews/mix')) {
        posts.push(request.postDataJSON())
      }
    })
    await page.route('**/api/previews/mix', (route) =>
      route.fulfill({
        status: 503,
        json: { statusCode: 503, code: 'SPOTIFY_UNAVAILABLE', message: 'Unavailable' },
      }),
    )
    await openMix(page, 1440)
    await page.route(/\/api\/artists\/search/, (route) => {
      const query = new URL(route.request().url()).searchParams.get('q') ?? ''
      return route.fulfill({
        json: { artists: ARTISTS.filter((artist) => artist.name.includes(query)) },
      })
    })

    const search = page.getByRole('combobox', { name: 'Artists' })
    await search.focus()
    for (const name of ['Sade', 'Maxwell', 'Low Tide']) {
      await page.keyboard.type(name)
      await expect(page.getByRole('option', { name })).toBeVisible()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(page.getByRole('button', { name: `Remove ${name}` })).toBeVisible()
    }

    const tabTo = async (target: Locator) => {
      for (let step = 0; step < 40; step += 1) {
        if (await target.evaluate((node) => node === document.activeElement)) {
          return
        }
        await page.keyboard.press('Tab')
      }
      throw new Error('The control is out of the tab order')
    }
    await tabTo(page.getByRole('button', { name: 'Remove Maxwell' }))
    await page.keyboard.press('Enter')
    await expect(channels(page)).toHaveCount(2)

    const fader = page.getByRole('slider', { name: 'Songs per artist' })
    await tabTo(fader)
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowDown')
    await expect(fader).toHaveValue('11')

    await tabTo(page.getByRole('radio', { name: 'Balanced' }))
    await page.keyboard.press('ArrowRight')
    await tabTo(page.getByRole('button', { name: 'Create playlist' }))
    await page.keyboard.press('Enter')

    await expect.poll(() => posts.length).toBe(1)
    expect(posts[0]).toMatchObject({
      kind: 'artist_mix',
      artistIds: ['artist0', 'artist10'],
      tracksPerSeed: 11,
      popularity: 'rarities',
    })
  })
})
