import type { Page } from '@playwright/test'
import {
  emptySelectionFilters,
  SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE,
  SPOTIFY_INTERRUPTED_RETRY_HEADER,
  type SpotifyPreviewDto,
} from '@melofuse/contracts'
import { expect, test } from './fixtures/test'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockEmptyUsageStats,
  mockGenres,
  testUser,
} from './fixtures/api-mocks'
import { jazzPreview, jazzTracks, PREVIEW_ID, publishedDestination } from './fixtures/playlists'

const MIX_PATH = '**/api/previews/mix'
const PREVIEW_PATH = `**/api/previews/${PREVIEW_ID}`
const NOW = new Date('2026-12-21T12:00:00.000Z')
const TITLE = 'Night Bus'
const SEED = { id: 'artist-1', name: 'Mira Vale' }
const settings = {
  kind: 'artist_mix',
  artistIds: [SEED.id],
  artists: [SEED],
  filters: emptySelectionFilters(),
  tracksPerSeed: 4,
  popularity: 'balanced',
  orderMode: 'artist',
} as const

const preview: SpotifyPreviewDto = {
  ...jazzPreview(),
  expiresAt: '2026-12-21T12:30:00.000Z',
  playlist: {
    name: TITLE,
    description: '',
    generation: {
      version: 2,
      exclusions: { artists: [], tracks: [] },
      targetDurationMinutes: null,
      kind: settings.kind,
      filters: settings.filters,
      popularity: settings.popularity,
      orderMode: settings.orderMode,
      tracksPerSeed: settings.tracksPerSeed,
      seeds: [SEED],
    },
    seeds: [{ type: 'artist', ...SEED }],
    tracks: jazzTracks.slice(0, 2).map((track, index) => ({
      ...track,
      name: index === 0 ? 'North Window' : 'Blue Road',
      artistName: SEED.name,
      artists: [SEED],
    })),
  },
  interruption: {
    provider: 'spotify',
    code: 'SPOTIFY_RATE_LIMITED',
    cause: 'rate_limit',
    requestedTrackCount: 4,
    deliveredTrackCount: 2,
    retryAfterSeconds: 120,
    retryAfterSource: 'spotify',
    observedAt: NOW.toISOString(),
  },
}

async function setup(page: Page, locale: string) {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.clock.install({ time: NOW })
  await mockAuthenticatedSession(page)
  await mockEmptyLibrary(page)
  await mockEmptyUsageStats(page)
  await mockGenres(page)
  await page.route('**/api/player/devices', (route) => route.fulfill({ json: { devices: [] } }))
  await page.addInitScript(({ locale, preview, settings, title, ownerId }) => {
    localStorage.setItem('melofuse.locale', locale)
    if (!sessionStorage.getItem('melofuse.spotifyPreview')) {
      sessionStorage.setItem('melofuse.spotifyPreview', JSON.stringify({
        version: 3,
        ownerId,
        feature: 'mix',
        request: settings,
        previewId: preview.previewId,
        expiresAt: preview.expiresAt,
        title,
        coverOption: false,
        saveAttempted: false,
        removedPositions: [],
      }))
    }
  }, { locale, preview, settings, title: TITLE, ownerId: testUser.id })
}

const locales = [
  {
    code: 'en',
    title: 'Generation interrupted',
    count: 'Found 2 of 4 songs',
    wait: 'Spotify asked us to wait',
    edit: 'Edit songs',
    remove: /^Remove Blue Road by/,
    save: 'Save to Spotify',
    dialog: 'Save 1 song to Spotify?',
    confirm: 'Save 1 song',
    description: /Only the song you selected will be saved/,
    review: 'Keep reviewing',
    saved: 'Saved to Spotify',
  },
  {
    code: 'es',
    title: 'Generación interrumpida',
    count: 'Encontramos 2 de 4 canciones',
    wait: 'Estimamos',
    edit: 'Editar canciones',
    remove: /^Quitar Blue Road de/,
    save: 'Guardar en Spotify',
    dialog: '¿Guardar 1 canción en Spotify?',
    confirm: 'Guardar 1 canción',
    description: /Se guarda solo la que seleccionaste/,
    review: 'Seguir revisando',
    saved: 'Guardada en Spotify',
  },
  {
    code: 'pt',
    title: 'Geração interrompida',
    count: 'Encontramos 2 de 4 músicas',
    wait: 'O Spotify pediu para esperarmos',
    edit: 'Editar músicas',
    remove: /^Remover Blue Road de/,
    save: 'Salvar no Spotify',
    dialog: 'Salvar 1 música no Spotify?',
    confirm: 'Salvar 1 música',
    description: /Só a música que você selecionou será salva/,
    review: 'Continuar revisando',
    saved: 'Salva no Spotify',
  },
]

for (const locale of locales) {
  test(`restores and confirms an interrupted Artist Mix at 360px in ${locale.code}`, async ({ page }) => {
    await setup(page, locale.code)
    const interruption = {
      ...preview.interruption!,
      ...(locale.code === 'es' ? { cause: 'cooldown', retryAfterSource: 'melofuse' } : {}),
    }
    const recoveries: string[] = []
    const saves: unknown[] = []
    await page.route(PREVIEW_PATH, (route) => {
      recoveries.push(route.request().headers().accept)
      return route.fulfill({ json: { ...preview, interruption, destination: null } })
    })
    await page.route(`${PREVIEW_PATH}/save`, (route) => {
      saves.push(route.request().postDataJSON())
      return route.fulfill({
        json: { ...preview, interruption, destination: { ...publishedDestination, positions: [1] } },
      })
    })

    await page.goto('/create/mix')
    const notice = page.getByRole('status').filter({ hasText: locale.title })
    const save = page.getByRole('button', { name: locale.save, exact: true })
    await expect(notice).toHaveCount(1)
    await expect(page.getByRole('heading', { name: TITLE })).toHaveAccessibleDescription(new RegExp(locale.title))
    await expect(notice).toContainText(locale.count)
    await expect(notice).toContainText(locale.wait)
    await expect(save).toBeDisabled()

    await page.reload()
    await expect(notice).toContainText(locale.wait)
    await expect(save).toBeDisabled()
    expect(recoveries).toEqual(Array(2).fill(`application/json, ${SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE}`))
    await page.clock.fastForward(121_000)
    await expect(notice).not.toContainText(locale.wait)
    await expect(save).toBeEnabled()

    await page.getByRole('button', { name: locale.edit }).click()
    await page.getByRole('button', { name: locale.remove }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('Blue Road', { exact: true })).toHaveCount(0)
    await save.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: locale.dialog })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAccessibleDescription(locale.description)
    await expect(dialog.getByRole('button', { name: locale.review })).toBeFocused()
    expect(await dialog.boundingBox()).toMatchObject({ width: expect.any(Number) })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    const bounds = (await dialog.boundingBox())!
    expect(bounds.x).toBeGreaterThan(0)
    expect(bounds.x + bounds.width).toBeLessThan(360)
    expect(saves).toHaveLength(0)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(save).toBeFocused()

    await page.keyboard.press('Enter')
    await dialog.getByRole('button', { name: locale.confirm }).click()
    await expect(page.getByRole('heading', { name: locale.saved })).toBeVisible()
    expect(saves).toEqual([
      expect.objectContaining({
        name: TITLE,
        trackSelection: [{ position: 1, trackId: 'track-1' }],
        confirmInterruptedTrackCount: 1,
      }),
    ])
  })
}

test('negotiates a fresh manual retry and accepts the old API response shape', async ({ page }) => {
  await setup(page, 'en')
  await page.route(PREVIEW_PATH, (route) => route.fulfill({
    json: {
      ...preview,
      interruption: { ...preview.interruption, retryAfterSeconds: null, retryAfterSource: null },
      destination: null,
    },
  }))
  const retries: Record<string, string>[] = []
  await page.route(MIX_PATH, (route) => {
    retries.push(route.request().headers())
    const { interruption: _interruption, ...legacy } = preview
    return route.fulfill({ json: { ...legacy, playlist: { ...legacy.playlist, name: 'Another Night' } } })
  })

  await page.goto('/create/mix')
  await expect(page.getByText('Generation interrupted')).toBeVisible()
  await page.getByRole('button', { name: 'Create again' }).click()
  await expect(page.getByRole('heading', { name: 'Another Night' })).toBeVisible()
  await expect(page.getByText('Generation interrupted')).toHaveCount(0)
  expect(retries).toEqual([
    expect.objectContaining({
      accept: `application/x-ndjson, ${SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE}`,
      [SPOTIFY_INTERRUPTED_RETRY_HEADER.toLowerCase()]: PREVIEW_ID,
    }),
  ])
})
