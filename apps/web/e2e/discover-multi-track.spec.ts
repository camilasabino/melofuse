import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockGenerationStream,
  mockRecipeArtwork,
} from './fixtures/api-mocks'
import { generationProgress, jazzPreview } from './fixtures/playlists'

const WIDTHS = [320, 390, 768, 1024, 1440]
const SONGS = [
  ['While My Guitar Gently Weeps - Remastered 2009', 'The Beatles'],
  ['Cranes', 'Solange'],
  ['Llegaron los Peces al Fondo del Mar', 'Babasónicos'],
  ['Supercalifragilisticexpialidocious', 'Julie Andrews'],
  ['Orange Moon', 'Erykah Badu'],
].map(([name, artistName], index) => ({
  id: `track${index}`,
  name,
  artistId: `artist${index}`,
  artistName,
  durationMs: 240_000,
  popularity: 40,
  uri: `spotify:track:track${index}`,
  externalUrl: `https://open.spotify.com/track/track${index}`,
}))

const locales = [
  {
    code: 'en',
    mode: 'Song',
    songs: 'Songs',
    hint: 'Find related songs. The songs you pick stay out of the playlist.',
    limit: 'Up to 5 songs. Remove one to add another.',
    create: 'Create playlist',
    open: (name: string, artist: string) => `Open ${name} by ${artist} in Spotify`,
    remove: (name: string) => `Remove ${name}`,
  },
  {
    code: 'es',
    mode: 'Canción',
    songs: 'Canciones',
    hint: 'Busca canciones similares. Las que elegiste quedan afuera de la playlist.',
    limit: 'Hasta 5 canciones. Quita una para agregar otra.',
    create: 'Crear playlist',
    open: (name: string, artist: string) => `Abrir ${name} de ${artist} en Spotify`,
    remove: (name: string) => `Quitar ${name}`,
  },
  {
    code: 'pt',
    mode: 'Música',
    songs: 'Músicas',
    hint: 'Encontre músicas parecidas. As faixas que você escolheu ficam de fora da playlist.',
    limit: 'Até 5 músicas. Remova uma para adicionar outra.',
    create: 'Criar playlist',
    open: (name: string, artist: string) => `Abrir ${name} de ${artist} no Spotify`,
    remove: (name: string) => `Remover ${name}`,
  },
] as const

type Copy = (typeof locales)[number]

const base = jazzPreview()
const generation = {
  version: 2 as const,
  exclusions: { artists: [], tracks: [] },
  targetDurationMinutes: null,
  kind: 'discover_track' as const,
  targetTrackCount: 10,
  seed: seedIdentity(SONGS[0]),
  additionalSeeds: SONGS.slice(1).map(seedIdentity),
  filters: base.playlist!.generation.filters,
  popularity: 'balanced' as const,
  orderMode: 'random' as const,
}
const multiSeedPreview = jazzPreview({
  playlist: {
    ...base.playlist!,
    name: 'Melofuse · Discover · While My Guitar Gently Weeps + 4',
    generation,
    seeds: SONGS.map((song) => ({
      type: 'track' as const,
      ...seedIdentity(song),
      albumImageUrl: null,
    })),
  },
})

function seedIdentity({ id, name, artistId, artistName }: (typeof SONGS)[number]) {
  return { id, name, artistId, artistName }
}

async function setup(page: Page, locale: string) {
  await mockAuthenticatedSession(page)
  await mockEmptyLibrary(page)
  await mockRecipeArtwork(page)
  await page.route(/\/api\/tracks\/search/, (route) =>
    route.fulfill({ json: { tracks: SONGS } }),
  )
  await page.addInitScript((code) => {
    localStorage.setItem('melofuse.locale', code)
  }, locale)
}

async function pickAll(page: Page, copy: Copy) {
  await page.goto('/create/discover')
  await page.getByRole('radio', { name: copy.mode }).check({ force: true })
  const search = page.getByRole('combobox', { name: copy.songs })
  for (const song of SONGS) {
    await search.fill(song.name.slice(0, 4))
    await page.getByRole('option', { name: song.name }).first().click()
  }
}

async function expectNoOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
}

async function expectEverySong(scope: Locator, copy: Copy) {
  for (const song of SONGS) {
    const link = scope.getByRole('link', { name: copy.open(song.name, song.artistName) })
    await expect(link).toBeVisible()
    await expect(scope.getByText(song.artistName, { exact: true })).toBeVisible()
    expect(
      await link.evaluate((node) => {
        const item = node.closest('li')!.getBoundingClientRect()
        const box = node.getBoundingClientRect()
        return box.right <= item.right + 1
      }),
    ).toBe(true)
  }
}

async function expectChipsInsideForm(page: Page, copy: Copy) {
  const form = page.locator('fieldset').filter({ has: page.getByRole('combobox') })
  const formBox = (await form.boundingBox())!
  await expectEverySong(form, copy)
  for (const song of SONGS) {
    const remove = form.getByRole('button', { name: copy.remove(song.name), exact: true })
    await expect
      .poll(async () => {
        const box = (await remove.boundingBox())!
        return box.x + box.width <= formBox.x + formBox.width
      })
      .toBe(true)
  }
}

test.describe('Discover with several songs', () => {
  test('sends every song and shows all of them in the result', async ({ page }) => {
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

    await pickAll(page, locales[0])
    await expect(page.getByRole('combobox', { name: 'Songs' })).toBeDisabled()
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await expect.poll(() => posts.length).toBe(1)
    expect(posts[0]).toMatchObject({
      kind: 'discover_track',
      trackId: 'track0',
      additionalTracks: [1, 2, 3, 4].map((index) => ({ id: `track${index}` })),
    })
    stream.release()

    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
    for (const song of SONGS) {
      await expect(
        page.getByRole('link', { name: locales[0].open(song.name, song.artistName) }),
      ).toBeVisible()
    }
    await expectNoOverflow(page)
  })

  for (const copy of locales) {
    for (const width of WIDTHS) {
      test(`fits five songs at ${width}px in ${copy.code}`, async ({ page }) => {
        await setup(page, copy.code)
        await page.setViewportSize({ width, height: 900 })
        await pickAll(page, copy)

        await expect(page.getByText(copy.hint, { exact: true })).toBeVisible()
        await expect(page.getByText(copy.limit, { exact: true })).toBeVisible()
        await expect(page.getByText('5/5', { exact: true })).toBeVisible()
        await expectChipsInsideForm(page, copy)
        await expectNoOverflow(page)
      })
    }
  }

  for (const { width, height, maxBoardHeight } of [
    { width: 390, height: 844, maxBoardHeight: 500 },
    { width: 768, height: 1024, maxBoardHeight: 330 },
    { width: 1440, height: 900, maxBoardHeight: 310 },
  ]) {
    test(`keeps the board compact with an exceptional title at ${width}px`, async ({
      page,
    }) => {
      const title =
        'Piano Concerto No. 21 in C Major, K. 467 "Elvira Madigan": II. Andante (Live at the Royal Albert Hall / Remastered 2011)'
      const songs = ['Rain', title, 'Cranes', 'Orange Moon', 'Llegaron los Peces'].map(
        (name, index) => ({ ...SONGS[index], name }),
      )
      await setup(page, 'en')
      await page.route(/\/api\/tracks\/search/, (route) =>
        route.fulfill({ json: { tracks: songs } }),
      )
      await page.setViewportSize({ width, height })
      await page.goto('/create/discover')
      await page.getByRole('radio', { name: 'Song' }).check({ force: true })
      for (const { name } of songs) {
        await page.getByRole('combobox', { name: 'Songs' }).fill(name.slice(0, 4))
        await page.getByRole('option', { name }).first().click()
      }

      const board = page.getByRole('group', { name: /^Selected songs:/ })
      await expect(board.getByRole('listitem')).toHaveCount(songs.length)
      await expect(board.getByText(title, { exact: true })).toBeVisible()
      expect(
        await board
          .getByRole('listitem')
          .evaluateAll((items) =>
            items.every((item) => item.scrollWidth <= item.clientWidth + 1),
          ),
      ).toBe(true)
      expect((await board.boundingBox())!.height).toBeLessThanOrEqual(maxBoardHeight)
      await expectNoOverflow(page)
    })
  }

  test('lists every song of a saved recipe in Library and reuses them', async ({
    page,
  }) => {
    await setup(page, 'en')
    await page.setViewportSize({ width: 320, height: 800 })
    const creation = {
      id: 'songs-1',
      name: 'Five songs outward',
      kind: 'discover_track',
      seedCount: 5,
      trackCount: 10,
      totalDurationMs: 2_400_000,
      hasCover: false,
      createdAt: '2026-09-25T12:00:00.000Z',
      publication: { state: 'unknown', spotifyUrl: null, checkedAt: null },
    }
    await page.route(/\/api\/playlists(\?.*)?$/, (route) =>
      route.fulfill({ json: { playlists: [creation], total: 1, limit: 10, offset: 0 } }),
    )
    await page.route('**/api/playlists/songs-1', (route) =>
      route.fulfill({ json: { ...creation, description: '', generation } }),
    )

    await page.goto('/library')
    await page
      .getByRole('button', { name: 'View recipe for Five songs outward' })
      .click()
    await expectEverySong(page.locator('#main-content'), locales[0])
    await expectNoOverflow(page)

    await page
      .getByRole('link', { name: 'Reuse recipe for Five songs outward' })
      .click()
    await expect(page.getByText('5/5', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('group', {
        name: `Selected songs: ${SONGS.map((song) => song.name).join(', ')}`,
      }),
    ).toBeVisible()
  })
})
