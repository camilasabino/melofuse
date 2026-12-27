import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockGenerationStream,
  mockRecipeArtwork,
} from './fixtures/api-mocks'
import { generationProgress, jazzPreview } from './fixtures/playlists'

const locales = [
  {
    code: 'en',
    artist: 'Artist',
    create: 'Create playlist',
    hint: 'A lower limit gives each artist more room in the playlist.',
    counter: 'Artist limit for this playlist',
    songs: 'How many songs',
    value: 'Up to 12 artists',
    capped: 'Maximum 2, set by the song count.',
    two: 'Up to 2 artists',
    clamped: 'Artist limit lowered to 4 to fit the song count.',
  },
  {
    code: 'es',
    artist: 'Artista',
    create: 'Crear playlist',
    hint: 'Con un límite más bajo, cada artista tiene más lugar en la playlist.',
    counter: 'Límite de artistas en la playlist',
    songs: 'Cuántas canciones',
    value: 'Hasta 12 artistas',
    capped: 'Máximo 2 por la cantidad de canciones.',
    two: 'Hasta 2 artistas',
    clamped: 'Bajamos el límite a 4 artistas para ajustarlo a la cantidad de canciones.',
  },
  {
    code: 'pt',
    artist: 'Artista',
    create: 'Criar playlist',
    hint: 'Com um limite menor, sobra mais espaço para cada artista na playlist.',
    counter: 'Limite de artistas na playlist',
    songs: 'Quantas músicas',
    value: 'Até 12 artistas',
    capped: 'Máximo 2 pela quantidade de músicas.',
    two: 'Até 2 artistas',
    clamped: 'Reduzimos o limite para 4 artistas para ajustá-lo à quantidade de músicas.',
  },
] as const

async function setup(page: Page, locale: string) {
  await mockAuthenticatedSession(page)
  await mockEmptyLibrary(page)
  await mockRecipeArtwork(page)
  await page.route(/\/api\/artists\/search/, (route) =>
    route.fulfill({ json: { artists: [{ id: 'sade', name: 'Sade' }] } }),
  )
  await page.addInitScript((code) => {
    localStorage.setItem('melofuse.locale', code)
  }, locale)
}

function limitKeys(page: Page): Locator {
  return page.locator('.stepper button')
}

async function expectUnclipped(node: Locator) {
  await expect(node).toBeVisible()
  expect(
    await node.evaluate((element) => {
      const box = element.getBoundingClientRect()
      return (
        element.scrollWidth <= element.clientWidth + 1 &&
        box.left >= 0 &&
        box.right <= window.innerWidth
      )
    }),
  ).toBe(true)
}

async function fitsViewport(page: Page): Promise<boolean> {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )
}

async function expectVisibleNotice(page: Page, text: string) {
  const notice = page.getByRole('status').filter({ hasText: text })
  await expect(notice).toBeVisible()
  expect((await notice.boundingBox())!.width).toBeGreaterThan(1)
  expect(await fitsViewport(page)).toBe(true)
}

test.describe('Discover artist limit', () => {
  test('sends the chosen limit with an artist seed only', async ({ page }) => {
    await setup(page, 'en')
    const posts: unknown[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().includes('/api/previews/discover')) {
        posts.push(request.postDataJSON())
      }
    })
    const stream = mockGenerationStream(page, '**/api/previews/discover', [
      generationProgress,
      { type: 'result', playlist: jazzPreview() },
    ])

    await page.goto('/create/discover')
    await page.getByRole('combobox').fill('Sade')
    await page.getByRole('option').first().click()
    const counter = page.getByRole('spinbutton', { name: 'Artist limit for this playlist' })
    await expect(counter).toHaveValue('10')
    await counter.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(counter).toHaveValue('8')
    await expect(counter).toHaveAttribute('aria-valuetext', 'Up to 8 artists')

    await page.getByRole('button', { name: 'Create playlist' }).click()
    await expect.poll(() => posts.length).toBe(1)
    expect(posts[0]).toMatchObject({
      kind: 'discover_artist',
      targetTrackCount: 10,
      maxArtists: 8,
    })
    stream.release()
  })

  for (const copy of locales) {
    for (const width of [320, 390]) {
      test(`fits ${width}px in ${copy.code}`, async ({ page }) => {
        await setup(page, copy.code)
        await page.setViewportSize({ width, height: 900 })
        await page.goto('/create/discover')

        const counter = page.getByRole('spinbutton', { name: copy.counter })
        const songs = page.getByRole('slider', { name: copy.songs })
        const control = page.locator('.stepper')
        await songs.fill('50')
        await expect(counter).toHaveValue('12')

        for (const node of [
          control.getByText(copy.counter, { exact: true }),
          control.getByText(copy.hint, { exact: true }),
        ]) {
          await expectUnclipped(node)
        }
        for (const target of await limitKeys(page).all()) {
          const box = (await target.boundingBox())!
          expect(box.width).toBeGreaterThanOrEqual(44)
          expect(box.height).toBeGreaterThanOrEqual(44)
        }
        expect(await fitsViewport(page)).toBe(true)

        await counter.fill('11')
        await counter.press('Enter')
        await songs.fill('4')
        await expectVisibleNotice(page, copy.clamped)

        await songs.fill('2')
        await expect(counter).toBeDisabled()
        await expect(counter).toHaveValue('2')
        for (const target of await limitKeys(page).all()) {
          await expect(target).toBeDisabled()
        }
        await expect(control.getByText(copy.capped, { exact: true })).toBeVisible()
        expect(await fitsViewport(page)).toBe(true)
      })
    }
  }
})

test.describe('Discover artist limit by touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('steps once per tap and repeats while held', async ({ page }) => {
    await setup(page, 'en')
    await page.goto('/create/discover')
    const counter = page.getByRole('spinbutton', { name: 'Artist limit for this playlist' })
    const less = page.getByRole('button', { name: 'Decrease the maximum number of artists' })
    await less.scrollIntoViewIfNeeded()

    await less.tap()
    await expect(counter).toHaveValue('9')

    await less.hover()
    await page.mouse.down()
    await expect(less).toBeDisabled()
    await page.mouse.up()
    await expect(counter).toHaveValue('2')
  })
})
