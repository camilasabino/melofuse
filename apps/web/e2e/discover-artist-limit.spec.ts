import type { Page } from '@playwright/test'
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
    advanced: 'Advanced',
    artist: 'Artist',
    create: 'Create Fuselist',
    limit: 'Limit how many artists',
    hint: 'Fewer artists can mean fewer songs if their catalogs are short.',
    slider: 'Artist limit',
    songs: 'How many songs',
    value: 'Up to 12 artists',
    unavailable: 'Choose at least 3 songs to limit artists.',
    clamped: 'Artist limit lowered to 4 to fit the song count.',
    removed: 'Artist limit turned off: it needs at least 3 songs.',
  },
  {
    code: 'es',
    advanced: 'Avanzado',
    artist: 'Artista',
    create: 'Crear Fuselist',
    limit: 'Limitar la cantidad de artistas',
    hint: 'Con menos artistas puede haber menos canciones si sus catálogos son cortos.',
    slider: 'Límite de artistas',
    songs: 'Cuántas canciones',
    value: 'Hasta 12 artistas',
    unavailable: 'Elige al menos 3 canciones para limitar artistas.',
    clamped: 'Bajamos el límite a 4 artistas para ajustarlo a la cantidad de canciones.',
    removed: 'Desactivamos el límite de artistas: necesita al menos 3 canciones.',
  },
  {
    code: 'pt',
    advanced: 'Avançado',
    artist: 'Artista',
    create: 'Criar Fuselist',
    limit: 'Limitar a quantidade de artistas',
    hint: 'Com menos artistas pode haver menos músicas se os catálogos deles forem curtos.',
    slider: 'Limite de artistas',
    songs: 'Quantas músicas',
    value: 'Até 12 artistas',
    unavailable: 'Escolha pelo menos 3 músicas para limitar artistas.',
    clamped: 'Reduzimos o limite para 4 artistas para ajustá-lo à quantidade de músicas.',
    removed: 'Desativamos o limite de artistas: são necessárias pelo menos 3 músicas.',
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
    await page.getByRole('button', { name: 'Advanced' }).click()
    await page.getByRole('switch', { name: 'Limit how many artists' }).click()

    const slider = page.getByRole('slider', { name: 'Artist limit' })
    await expect(slider).toHaveValue('10')
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuetext', 'Up to 8 artists')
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
        await page.getByRole('button', { name: copy.advanced }).click()

        const toggle = page.getByRole('switch', { name: copy.limit })
        await toggle.click()
        const slider = page.getByRole('slider', { name: copy.slider })
        await page.getByRole('slider', { name: copy.songs }).fill('50')
        await toggle.click()
        await toggle.click()
        await expect(slider).toHaveValue('12')

        for (const text of [copy.limit, copy.hint, copy.value]) {
          const node = page.getByText(text, { exact: true }).first()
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
        expect(await fitsViewport(page)).toBe(true)

        await page.getByRole('button', { name: copy.advanced }).click()
        await page.getByRole('slider', { name: copy.songs }).fill('4')
        await expectVisibleNotice(page, copy.clamped)

        await page.getByRole('slider', { name: copy.songs }).fill('2')
        await expectVisibleNotice(page, copy.removed)

        await page.getByRole('button', { name: copy.advanced }).click()
        await expect(toggle).toBeDisabled()
        await expect(page.getByText(copy.unavailable, { exact: true })).toBeVisible()
        expect(await fitsViewport(page)).toBe(true)
      })
    }
  }
})
