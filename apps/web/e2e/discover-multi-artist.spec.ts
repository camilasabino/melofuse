import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockGenerationStream,
  mockRecipeArtwork,
} from './fixtures/api-mocks'
import { generationProgress, jazzPreview } from './fixtures/playlists'

const WIDTHS = [320, 390, 768, 1024, 1440]
const ARTISTS = [
  'Sade',
  'Maxwell',
  'Godspeed You! Black Emperor',
  'Los Fabulosos Cadillacs',
  'Erykah Badu',
].map((name, index) => ({ id: `artist${index}`, name }))
const NAMES = ARTISTS.map((artist) => artist.name)

const locales = [
  {
    code: 'en',
    removePrefix: 'Remove',
    artists: 'Artists',
    recipe: 'Your recipe',
    hint: 'Discover other artists related to your picks.',
    limit: 'Up to 5 artists. Remove one to add another.',
    create: 'Create Fuselist',
    open: (name: string) => `Open ${name} in Spotify`,
  },
  {
    code: 'es',
    removePrefix: 'Quitar',
    artists: 'Artistas',
    recipe: 'Tu receta',
    hint: 'Descubre otros artistas relacionados con tu selección.',
    limit: 'Hasta 5 artistas. Quita uno para agregar otro.',
    create: 'Crear Fuselist',
    open: (name: string) => `Abrir ${name} en Spotify`,
  },
  {
    code: 'pt',
    removePrefix: 'Remover',
    artists: 'Artistas',
    recipe: 'Sua receita',
    hint: 'Descubra outros artistas relacionados com as suas escolhas.',
    limit: 'Até 5 artistas. Remova um para adicionar outro.',
    create: 'Criar Fuselist',
    open: (name: string) => `Abrir ${name} no Spotify`,
  },
] as const

const base = jazzPreview()
const multiSeedPreview = jazzPreview({
  playlist: {
    ...base.playlist!,
    name: 'Melofuse · Discover · Sade + 4',
    generation: {
      version: 2,
      exclusions: { artists: [], tracks: [] },
      targetDurationMinutes: null,
      kind: 'discover_artist',
      targetTrackCount: 10,
      seed: ARTISTS[0],
      additionalSeeds: ARTISTS.slice(1),
      filters: base.playlist!.generation.filters,
      popularity: 'balanced',
      orderMode: 'random',
    },
    seeds: ARTISTS.map((artist) => ({ type: 'artist' as const, ...artist })),
  },
})

async function setup(page: Page, locale: string) {
  await mockAuthenticatedSession(page)
  await mockEmptyLibrary(page)
  await mockRecipeArtwork(page)
  await page.route(/\/api\/artists\/search/, (route) =>
    route.fulfill({ json: { artists: ARTISTS } }),
  )
  await page.addInitScript((code) => {
    localStorage.setItem('melofuse.locale', code)
  }, locale)
}

async function pickAll(page: Page, label: string) {
  const search = page.getByRole('combobox', { name: label })
  for (const name of NAMES) {
    await search.fill(name.slice(0, 4))
    await page.getByRole('option', { name }).first().click()
  }
}

async function expectNoOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
}

async function expectChipsInsideForm(page: Page, removePrefix: string) {
  const form = page.locator('fieldset').filter({ has: page.getByRole('combobox') })
  const formBox = (await form.boundingBox())!
  const buttons = form.getByRole('button', { name: new RegExp(`^${removePrefix} `) })
  await expect(buttons).toHaveCount(ARTISTS.length)
  for (const button of await buttons.all()) {
    await expect
      .poll(async () => {
        const box = (await button.boundingBox())!
        return box.x + box.width <= formBox.x + formBox.width
      })
      .toBe(true)
  }
}

test.describe('Discover with several artists', () => {
  test('sends every seed and shows all of them in the result', async ({ page }) => {
    await setup(page, 'en')
    const posts: unknown[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().includes('/api/previews/discover')) {
        posts.push(request.postDataJSON())
      }
    })
    const stream = mockGenerationStream(page, '**/api/previews/discover', [
      generationProgress,
      { type: 'result', playlist: multiSeedPreview },
    ])

    await page.goto('/create/discover')
    await pickAll(page, 'Artists')
    await expect(page.getByRole('combobox', { name: 'Artists' })).toBeDisabled()
    await page.getByRole('button', { name: 'Create Fuselist' }).click()
    await expect.poll(() => posts.length).toBe(1)
    expect(posts[0]).toMatchObject({
      kind: 'discover_artist',
      artistId: 'artist0',
      additionalArtistIds: ['artist1', 'artist2', 'artist3', 'artist4'],
    })
    stream.release()

    await expect(page.getByText('Fuselist · not saved yet')).toBeVisible()
    const stack = page.getByRole('img', { name: NAMES.join(', ') })
    await expect(stack).toBeVisible()
    for (const name of NAMES) {
      await expect(
        page.getByRole('link', { name: `Open ${name} in Spotify` }).first(),
      ).toBeVisible()
    }
    await expectNoOverflow(page)
  })

  for (const copy of locales) {
    for (const width of WIDTHS) {
      test(`fits five seeds at ${width}px in ${copy.code}`, async ({ page }) => {
        await setup(page, copy.code)
        await page.setViewportSize({ width, height: 900 })
        await page.goto('/create/discover')
        await pickAll(page, copy.artists)

        await expect(page.getByText(copy.hint, { exact: true })).toBeVisible()
        await expect(page.getByText(copy.limit, { exact: true })).toBeVisible()
        await expect(page.getByText('5/5', { exact: true })).toBeVisible()
        const recipe = page.getByRole('region', { name: copy.recipe })
        for (const name of NAMES) {
          await expect(recipe.getByRole('link', { name: copy.open(name) })).toBeVisible()
        }
        await expectNoOverflow(page)
        await expectChipsInsideForm(page, copy.removePrefix)
      })
    }
  }
})
