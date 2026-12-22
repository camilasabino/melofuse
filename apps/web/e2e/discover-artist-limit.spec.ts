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
    recipe: 'Your recipe',
    artist: 'Artist',
    create: 'Create Fuselist',
    hint: 'Choose fewer artists to explore more songs from each one. You may get fewer songs if their catalogs are limited.',
    slider: 'Maximum number of artists',
    songs: 'How many songs',
    value: 'Up to 12 artists',
    two: 'Up to 2 artists',
    clamped: 'Artist limit lowered to 4 to fit the song count.',
  },
  {
    code: 'es',
    recipe: 'Tu receta',
    artist: 'Artista',
    create: 'Crear Fuselist',
    hint: 'Elige menos artistas para explorar más canciones de cada uno. Puede que obtengas menos canciones si sus catálogos son limitados.',
    slider: 'Cantidad máxima de artistas',
    songs: 'Cuántas canciones',
    value: 'Hasta 12 artistas',
    two: 'Hasta 2 artistas',
    clamped: 'Bajamos el límite a 4 artistas para ajustarlo a la cantidad de canciones.',
  },
  {
    code: 'pt',
    recipe: 'Sua receita',
    artist: 'Artista',
    create: 'Criar Fuselist',
    hint: 'Escolha menos artistas para explorar mais músicas de cada um. Você pode receber menos músicas se os catálogos deles forem limitados.',
    slider: 'Quantidade máxima de artistas',
    songs: 'Quantas músicas',
    value: 'Até 12 artistas',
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

function artistLimitControl(page: Page, label: string, hint: string): Locator {
  return page
    .locator('div')
    .filter({ has: page.getByText(label, { exact: true }) })
    .filter({ has: page.getByText(hint, { exact: true }) })
    .last()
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
    const slider = page.getByRole('slider', { name: 'Maximum number of artists' })
    await expect(slider).toHaveValue('10')
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuetext', 'Up to 8 artists')
    await expect(
      artistLimitControl(
        page,
        locales[0].slider,
        locales[0].hint,
      ).getByText('Up to 8 artists', { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Your recipe' }).getByText('Up to 8 artists'),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Create Fuselist' }).click()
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

        const slider = page.getByRole('slider', { name: copy.slider })
        await page.getByRole('slider', { name: copy.songs }).fill('50')
        await expect(slider).toHaveValue('12')

        const control = artistLimitControl(page, copy.slider, copy.hint)
        const recipe = page.getByRole('region', { name: copy.recipe })
        for (const node of [
          control.getByText(copy.slider, { exact: true }),
          control.getByText(copy.hint, { exact: true }),
          control.getByText(copy.value, { exact: true }),
          recipe.getByText(copy.value, { exact: true }),
        ]) {
          await expectUnclipped(node)
        }
        expect(await fitsViewport(page)).toBe(true)

        await slider.fill('11')
        await slider.fill('12')
        await page.getByRole('slider', { name: copy.songs }).fill('4')
        await expectVisibleNotice(page, copy.clamped)

        await page.getByRole('slider', { name: copy.songs }).fill('2')
        await expect(slider).toHaveCount(0)
        await expect(control.getByText(copy.two, { exact: true })).toBeVisible()
        await expect(recipe.getByText(copy.two, { exact: true })).toBeVisible()
        expect(await fitsViewport(page)).toBe(true)
      })
    }
  }
})
