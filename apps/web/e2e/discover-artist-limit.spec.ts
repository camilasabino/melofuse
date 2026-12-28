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
    hint: 'Fewer artists, more room for each one.',
    counter: 'Artist limit',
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
    hint: 'Menos artistas, más espacio para cada uno.',
    counter: 'Límite de artistas',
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
    hint: 'Menos artistas, mais espaço para cada um.',
    counter: 'Limite de artistas',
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

async function boxOf(node: Locator) {
  return (await node.boundingBox())!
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
    const limit = page.getByRole('slider', { name: 'Artist limit' })
    await expect(limit).toHaveValue('10')
    await limit.focus()
    await page.keyboard.press('Home')
    await expect(limit).toHaveValue('2')
    await page.keyboard.press('End')
    await expect(limit).toHaveValue('10')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowDown')
    await expect(limit).toHaveValue('8')
    await expect(limit).toHaveAttribute('aria-valuetext', 'Up to 8 artists')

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
    for (const width of [320, 390, 768, 1440]) {
      test(`fits ${width}px in ${copy.code}`, async ({ page }) => {
        await setup(page, copy.code)
        await page.setViewportSize({ width, height: 900 })
        await page.goto('/create/discover')

        const limit = page.getByRole('slider', { name: copy.counter })
        const songs = page.getByRole('slider', { name: copy.songs })
        const control = page.locator('.fader').filter({ has: limit })
        await songs.fill('50')
        await expect(limit).toHaveValue('12')

        for (const node of [
          control.getByText(copy.counter, { exact: true }),
          control.getByText(copy.hint, { exact: true }),
        ]) {
          await expectUnclipped(node)
        }
        expect((await boxOf(limit)).height).toBeGreaterThanOrEqual(44)
        expect(await fitsViewport(page)).toBe(true)

        await limit.fill('11')
        await songs.fill('4')
        await expectVisibleNotice(page, copy.clamped)

        await songs.fill('2')
        await expect(limit).toBeDisabled()
        await expect(limit).toHaveValue('2')
        await expect(control.getByText(copy.capped, { exact: true })).toBeVisible()
        expect(await fitsViewport(page)).toBe(true)
      })
    }
  }

  for (const width of [390, 768, 1440]) {
    test(`shares one track with the songs fader at ${width}px`, async ({ page }) => {
      await setup(page, 'en')
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/create/discover')

      const limit = page.getByRole('slider', { name: 'Artist limit' })
      const songs = page.getByRole('slider', { name: 'How many songs' })
      const tracks = page.locator('.fader-lamps')
      await songs.fill('25')

      const songTrack = await boxOf(tracks.first())
      const artistTrack = await boxOf(tracks.last())
      expect(artistTrack.x).toBeCloseTo(songTrack.x, 0)
      expect(artistTrack.width).toBeCloseTo(songTrack.width, 0)

      const cell = songTrack.width / 50
      const songGrip = await boxOf(songs)
      const artistGrip = await boxOf(limit)
      const gripRadius = 18
      expect(artistGrip.x + artistGrip.width - gripRadius).toBeCloseTo(songTrack.x + 24.5 * cell, 0)
      expect(artistGrip.width).toBeLessThan(songGrip.width * 0.6)

      await page.mouse.click(songTrack.x + 45 * cell, artistGrip.y + artistGrip.height / 2)
      await expect(limit).toHaveValue('12')
      await page.mouse.click(songTrack.x + 19.5 * cell, artistGrip.y + artistGrip.height / 2)
      await expect(limit).toHaveValue('20')
      expect(await boxOf(tracks.last())).toEqual(artistTrack)
    })
  }

  test('keeps the track and its unavailable stretch in forced colors', async ({ page }) => {
    await setup(page, 'en')
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto('/create/discover')
    const limit = page.getByRole('slider', { name: 'Artist limit' })

    await expect(page.locator('.fader-lamps').last()).toBeVisible()
    expect(await limit.evaluate((node) => getComputedStyle(node).appearance)).toBe('none')
  })
})

test.describe('Discover artist limit by touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('sets the limit from a tap on the track', async ({ page }) => {
    await setup(page, 'en')
    await page.goto('/create/discover')
    const limit = page.getByRole('slider', { name: 'Artist limit' })
    await page.getByRole('slider', { name: 'How many songs' }).fill('50')
    await limit.scrollIntoViewIfNeeded()
    const box = await boxOf(limit)

    await page.touchscreen.tap(box.x + box.width - 2, box.y + box.height / 2)

    await expect(limit).toHaveValue('50')
  })
})
