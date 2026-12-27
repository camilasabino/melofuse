import type { Page, Request, Route } from '@playwright/test'
import type {
  SpotifyDestinationDto,
  SpotifyPreviewStateDto,
} from '@melofuse/contracts'
import { TERMS_VERSION } from '@melofuse/contracts'
import { expect, test } from './fixtures/test'
import { goTo } from './fixtures/navigation'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockEmptyUsageStats,
  mockGenerationStream,
  mockGenres,
  mockGuestSession,
  mockNoLatestPreview,
  testUser,
} from './fixtures/api-mocks'
import {
  generationProgress,
  jazzPreview,
  PREVIEW_ID,
  previewState,
  publishedDestination,
} from './fixtures/playlists'

const RESULT_MODULE = '**/src/components/playlist/ready-result.tsx*'
const SAVE_URL = `**/api/previews/${PREVIEW_ID}/save`
const STATE_URL = `**/api/previews/${PREVIEW_ID}`
const MIX_URL = '**/api/previews/mix'
const DISCOVER_URL = '**/api/previews/discover'
const LATEST_URL = '**/api/previews/latest'
const PREVIEW_LIFETIME_MS = 30 * 60_000
const STORAGE_KEY = 'melofuse.spotifyPreview'

function envelope(statusCode: number, code: string, details?: object) {
  return { statusCode, code, message: code, ...(details ? { details } : {}) }
}

function trackRequests(page: Page) {
  const saves: Request[] = []
  const generations: Request[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (request.method() === 'POST' && pathname.endsWith('/save')) {
      saves.push(request)
    }
    if (
      request.method() === 'POST' &&
      /\/api\/previews\/(mix|discover)$/.test(pathname)
    ) {
      generations.push(request)
    }
  })
  return { saves, generations }
}

function previewStream(page: Page, url = MIX_URL, previewId = PREVIEW_ID) {
  return mockGenerationStream(page, url, [
    generationProgress,
    { type: 'result', playlist: jazzPreview({ previewId }) },
  ])
}

function latestJazzPreview() {
  const { previewId, expiresAt, playlist } = jazzPreview()
  return {
    previewId,
    createdAt: new Date(Date.parse(expiresAt) - PREVIEW_LIFETIME_MS).toISOString(),
    expiresAt,
    playlist,
    request: {
      kind: 'genre_mix',
      genreIds: ['jazz'],
      popularity: 'balanced',
      tracksPerSeed: 1,
    },
  }
}

async function chooseJazz(page: Page) {
  await page.goto('/create/mix')
  await page
    .getByRole('group', { name: 'Artists or genres' })
    .getByText('Genres', { exact: true })
    .click()
  await page.getByRole('button', { name: /Jazz/ }).click()
}

async function generateJazzPreview(page: Page) {
  const stream = previewStream(page)
  await chooseJazz(page)
  await page.getByRole('button', { name: 'Create playlist' }).click()
  await expect(page.getByRole('heading', { name: 'Creating your playlist' })).toBeVisible()
  stream.release()
  await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
}

async function fulfillState(
  route: Route,
  destination: SpotifyDestinationDto | null,
  overrides: Partial<SpotifyPreviewStateDto> = {},
) {
  await route.fulfill({ json: previewState(destination, overrides) })
}

function saveButton(page: Page) {
  return page.getByRole('button', { name: 'Save to Spotify' })
}

test.describe('Spotify Mix preview and save', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedSession(page)
    await mockGenres(page)
    await mockEmptyLibrary(page)
    await mockEmptyUsageStats(page)
  })

  test('starts loading results with generation and keeps focus when the module arrives late', async ({
    page,
  }) => {
    const stream = previewStream(page)
    let pending: Route | undefined
    await page.route(RESULT_MODULE, (route) => {
      pending = route
    })

    await chooseJazz(page)
    expect(pending).toBeUndefined()
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await expect(page.getByRole('heading', { name: 'Creating your playlist' })).toBeVisible()
    await expect.poll(() => Boolean(pending)).toBe(true)

    stream.release()
    await page.waitForFunction((key) => sessionStorage.getItem(key) !== null, STORAGE_KEY)
    await expect(page.getByRole('progressbar')).toBeVisible()
    await expect(saveButton(page)).toHaveCount(0)

    await pending!.fallback()
    await expect(page.getByRole('heading', { name: 'Melofuse · Mix · Jazz' })).toBeFocused()
    await expect(saveButton(page)).toBeEnabled()
  })

  test('recovers the preview for the same account after the session lapses', async ({
    page,
  }) => {
    const { generations, saves } = trackRequests(page)
    await page.route(STATE_URL, (route) => fulfillState(route, null))
    await generateJazzPreview(page)
    await page.getByRole('button', { name: 'Edit title' }).click()
    await page.getByRole('textbox', { name: 'Playlist title' }).fill('Kept after lapse')
    await page.getByRole('button', { name: 'Done' }).click()

    await page.unroute('**/api/auth/me')
    await mockGuestSession(page)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Connect Spotify' })).toBeVisible()
    await expect(saveButton(page)).toHaveCount(0)
    expect(
      await page.evaluate((key) => sessionStorage.getItem(key), STORAGE_KEY),
    ).toContain(PREVIEW_ID)

    await page.unroute('**/api/auth/me')
    await mockAuthenticatedSession(page)
    await page.reload()

    await expect(page.getByRole('heading', { name: 'Kept after lapse' })).toBeVisible()
    await expect(saveButton(page)).toBeEnabled()
    expect(generations).toHaveLength(1)
    expect(saves).toHaveLength(0)
  })

  test('logging out in one real tab clears the preview in another open tab', async ({
    context,
    page,
  }) => {
    let signedIn = true
    const routeSession = async (tab: Page) => {
      await tab.route('**/api/auth/me', (route) =>
        route.fulfill({
          json: {
            user: signedIn ? testUser : null,
            spotifyAccess: true,
            terms: { version: TERMS_VERSION, accepted: true },
          },
        }),
      )
      await tab.route('**/api/auth/logout', (route) => {
        signedIn = false
        return route.fulfill({ json: { ok: true } })
      })
      await tab.route(STATE_URL, (route) => fulfillState(route, null))
      await mockNoLatestPreview(tab)
      await mockGenres(tab)
      await mockEmptyLibrary(tab)
      await mockEmptyUsageStats(tab)
    }
    await page.unroute('**/api/auth/me')
    await routeSession(page)
    const second = await context.newPage()
    await routeSession(second)

    await generateJazzPreview(page)
    const stream = previewStream(second)
    await chooseJazz(second)
    await second.getByRole('button', { name: 'Create playlist' }).click()
    stream.release()
    await expect(second.getByText('Ready to review', { exact: true })).toBeVisible()
    const stored = (tab: Page) =>
      tab.evaluate((key) => sessionStorage.getItem(key), STORAGE_KEY)
    expect(await stored(second)).toContain(PREVIEW_ID)

    await page.getByRole('button', { name: /Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()

    await expect(second.getByText('Ready to review')).toHaveCount(0)
    await expect(second.getByRole('button', { name: 'Connect Spotify' })).toBeVisible()
    expect(await stored(second)).toBeNull()
    expect(await stored(page)).toBeNull()
  })

  test('resumes the latest preview in a new tab and saves it once', async ({
    context,
    page,
  }) => {
    await generateJazzPreview(page)
    const second = await context.newPage()
    const { saves, generations } = trackRequests(second)
    await mockAuthenticatedSession(second)
    await mockGenres(second)
    await mockEmptyLibrary(second)
    await mockEmptyUsageStats(second)
    await second.route(LATEST_URL, (route) => route.fulfill({ json: latestJazzPreview() }))
    await second.route(STATE_URL, (route) => fulfillState(route, null))
    await second.route(SAVE_URL, (route) => fulfillState(route, publishedDestination))

    await second.goto('/app')
    const offer = second.getByRole('region', { name: 'Resume your playlist' })
    await expect(offer).toBeVisible()
    await expect(saveButton(second)).toHaveCount(0)
    await offer.getByRole('button', { name: 'Resume' }).click()

    await expect(second).toHaveURL(/\/create\/mix$/)
    await expect(second.getByRole('heading', { name: 'Melofuse · Mix · Jazz' })).toBeFocused()
    await saveButton(second).click()
    await expect(second.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    expect(saves).toHaveLength(1)
    expect(generations).toHaveLength(0)
  })

  test('tells the second tab the preview was already saved without claiming its edits', async ({
    context,
    page,
  }) => {
    let published: string | null = null
    const routeSave = async (tab: Page) => {
      await tab.route(SAVE_URL, (route) => {
        published ??= (route.request().postDataJSON() as { name: string }).name
        return fulfillState(route, publishedDestination, {
          playlist: { ...jazzPreview().playlist, name: published },
        })
      })
    }
    await routeSave(page)
    await page.route(STATE_URL, (route) => fulfillState(route, null))
    await generateJazzPreview(page)

    const second = await context.newPage()
    await mockAuthenticatedSession(second)
    await mockGenres(second)
    await mockEmptyLibrary(second)
    await mockEmptyUsageStats(second)
    await second.route(LATEST_URL, (route) => route.fulfill({ json: latestJazzPreview() }))
    await second.route(STATE_URL, (route) => fulfillState(route, null))
    await routeSave(second)
    await second.goto('/create/mix')
    await second.getByRole('button', { name: 'Resume' }).click()
    await second.getByRole('button', { name: 'Edit title' }).click()
    await second.getByRole('textbox', { name: 'Playlist title' }).fill('Second tab title')
    await second.getByRole('button', { name: 'Done' }).click()

    await saveButton(page).click()
    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    await saveButton(second).click()

    await expect(second.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    await expect(second.getByRole('heading', { name: 'Melofuse · Mix · Jazz' })).toBeVisible()
    await expect(second.getByText('Second tab title')).toHaveCount(0)
  })

  test('recovers a stale result module without generating twice', async ({ page }) => {
    const { generations } = trackRequests(page)
    const stream = previewStream(page)
    await page.route(STATE_URL, (route) => fulfillState(route, null))
    await chooseJazz(page)
    let reloads = 0
    page.on('request', (request) => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        reloads += 1
      }
    })
    await page.route(RESULT_MODULE, (route) =>
      reloads ? route.fallback() : route.fulfill({ status: 404 }),
    )

    const missing = page.waitForResponse(RESULT_MODULE)
    await page.getByRole('button', { name: 'Create playlist' }).click()
    expect((await missing).status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Creating your playlist' })).toBeVisible()

    expect(reloads).toBe(0)
    stream.release()
    await expect(saveButton(page)).toBeEnabled()
    expect(reloads).toBe(1)
    expect(generations).toHaveLength(1)
  })

  test('generates a preview without saving, then saves once with the edited title', async ({
    page,
  }) => {
    const { saves, generations } = trackRequests(page)
    await page.route(SAVE_URL, (route) => fulfillState(route, publishedDestination))

    await generateJazzPreview(page)

    expect(saves).toHaveLength(0)
    expect(generations).toHaveLength(1)
    expect(generations[0].postDataJSON()).not.toHaveProperty('persistToLibrary')
    await expect(page.getByText(/Expires in/)).toBeVisible()
    await expect(page.getByRole('link', { name: /Open in Spotify/ })).toHaveCount(0)

    await page.getByRole('button', { name: 'Edit title' }).click()
    await page.getByRole('textbox', { name: 'Playlist title' }).fill('Late night jazz')
    await page.getByRole('button', { name: 'Done' }).click()
    await saveButton(page).click()

    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Open in Spotify/ })).toBeVisible()
    expect(saves).toHaveLength(1)
    expect(saves[0].postDataJSON()).toMatchObject({
      name: 'Late night jazz',
      persistToLibrary: true,
    })
    expect(saves[0].postDataJSON().coverImageBase64).toEqual(expect.any(String))
  })

  test('sends one save request on a double click and on Enter', async ({ page }) => {
    const { saves } = trackRequests(page)
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(SAVE_URL, async (route) => {
      await gate
      await fulfillState(route, publishedDestination)
    })
    await generateJazzPreview(page)

    await saveButton(page).dblclick()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Saving to Spotify…' })).toBeDisabled()
    release()

    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    expect(saves).toHaveLength(1)
  })

  test('restores an unsaved preview, its title draft and cover option after a reload', async ({
    page,
  }) => {
    const { saves } = trackRequests(page)
    await page.route(STATE_URL, (route) => fulfillState(route, null))
    await page.route(SAVE_URL, (route) => fulfillState(route, publishedDestination))
    await generateJazzPreview(page)
    await page.getByRole('button', { name: 'Edit title' }).click()
    await page.getByRole('textbox', { name: 'Playlist title' }).fill('Kept across reload')
    await page.getByRole('button', { name: 'Done' }).click()
    await page.getByRole('switch', { name: 'Add a cover image' }).click()

    const stored = await page.evaluate((key) => sessionStorage.getItem(key), STORAGE_KEY)
    expect(JSON.parse(stored ?? 'null')).toMatchObject({
      previewId: PREVIEW_ID,
      title: 'Kept across reload',
      coverOption: false,
    })
    expect(stored).not.toContain('So What')

    await page.reload()

    await expect(page.getByRole('heading', { name: 'Kept across reload' })).toBeVisible()
    await expect(page.getByRole('switch', { name: 'Add a cover image' })).not.toBeChecked()
    await saveButton(page).click()
    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    expect(saves).toHaveLength(1)
    expect(saves[0].postDataJSON()).not.toHaveProperty('coverImageBase64')
  })

  test('reconciles a publication that was running at reload without posting again', async ({
    page,
  }) => {
    const { saves } = trackRequests(page)
    await page.route(SAVE_URL, () => new Promise(() => undefined))
    await generateJazzPreview(page)
    await saveButton(page).click()
    await expect(page.getByRole('button', { name: 'Saving to Spotify…' })).toBeVisible()
    await expect.poll(() => saves.length).toBe(1)

    let reads = 0
    await page.route(STATE_URL, (route) => {
      reads += 1
      return fulfillState(route, reads === 1 ? { status: 'publishing' } : publishedDestination)
    })
    await page.reload()

    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible({ timeout: 10_000 })
    expect(saves).toHaveLength(1)
  })

  test('reconciles a 409 through status reads and never repeats the save', async ({ page }) => {
    const { saves } = trackRequests(page)
    await page.route(SAVE_URL, (route) =>
      route.fulfill({ status: 409, json: envelope(409, 'PREVIEW_SAVE_IN_PROGRESS') }),
    )
    let reads = 0
    await page.route(STATE_URL, (route) => {
      reads += 1
      return fulfillState(route, reads < 2 ? { status: 'publishing' } : publishedDestination)
    })
    await generateJazzPreview(page)

    await saveButton(page).click()

    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible({ timeout: 10_000 })
    expect(saves).toHaveLength(1)
  })

  test('returns to the unsaved preview when a dropped save never reached the server', async ({
    page,
  }) => {
    const { saves } = trackRequests(page)
    await page.route(SAVE_URL, (route) => route.abort('connectionreset'))
    await page.route(STATE_URL, (route) => fulfillState(route, null))
    await generateJazzPreview(page)

    await saveButton(page).click()

    await expect(page.getByRole('alert')).toBeVisible({ timeout: 10_000 })
    await expect(saveButton(page)).toBeEnabled()
    expect(saves).toHaveLength(1)
  })

  test('waits out a rate limit and then saves', async ({ page }) => {
    await page.clock.install()
    const { saves } = trackRequests(page)
    let attempts = 0
    await page.route(SAVE_URL, (route) => {
      attempts += 1
      return attempts === 1
        ? route.fulfill({
            status: 429,
            json: envelope(429, 'RATE_LIMITED', { retryAfterSeconds: 30 }),
          })
        : fulfillState(route, publishedDestination)
    })
    await generateJazzPreview(page)

    await saveButton(page).click()
    await expect(page.getByRole('alert')).toContainText(/wait|later|try again/i)
    await expect(saveButton(page)).toBeDisabled()
    await page.clock.fastForward(31_000)
    await expect(saveButton(page)).toBeEnabled()
    await saveButton(page).click()

    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    expect(saves).toHaveLength(2)
  })

  test('keeps the preview after a confirmed rejection and saves on a retry', async ({ page }) => {
    const { saves } = trackRequests(page)
    let attempts = 0
    await page.route(SAVE_URL, (route) => {
      attempts += 1
      return attempts === 1
        ? route.fulfill({ status: 502, json: envelope(502, 'SPOTIFY_REQUEST_REJECTED') })
        : fulfillState(route, publishedDestination)
    })
    await generateJazzPreview(page)

    await saveButton(page).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Melofuse · Mix · Jazz' })).toBeVisible()
    await saveButton(page).click()

    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    expect(saves).toHaveLength(2)
  })

  for (const [reason, url, copy] of [
    ['outcome_unknown', null, /may exist in your account/],
    ['tracks_incomplete', 'https://open.spotify.com/playlist/p1', /check for missing songs/],
    ['library_not_saved', 'https://open.spotify.com/playlist/p1', /couldn’t save the recipe to your Library/],
    ['interrupted', null, /Saving was interrupted/],
  ] as const) {
    test(`explains an incomplete save (${reason}) and offers no new save`, async ({ page }) => {
      const { saves } = trackRequests(page)
      await page.route(SAVE_URL, (route) =>
        fulfillState(route, { status: 'publish_incomplete', spotifyUrl: url, reason }),
      )
      await generateJazzPreview(page)

      await saveButton(page).click()

      await expect(page.getByRole('alert').filter({ hasText: copy })).toBeVisible()
      await expect(saveButton(page)).toHaveCount(0)
      await expect(page.getByRole('link', { name: /Open in Spotify/ })).toHaveCount(url ? 1 : 0)
      expect(saves).toHaveLength(1)
    })
  }

  test('asks to reconnect on a Spotify authorization error and keeps the preview', async ({
    page,
  }) => {
    await page.route(SAVE_URL, (route) =>
      route.fulfill({ status: 401, json: envelope(401, 'SPOTIFY_REAUTH_REQUIRED') }),
    )
    await page.route(STATE_URL, (route) => fulfillState(route, null))
    await generateJazzPreview(page)

    await saveButton(page).click()

    await expect(page.getByRole('button', { name: 'Connect Spotify' })).toBeVisible()
    await page.reload()
    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
  })

  test('navigating away during generation and during a save keeps the run in the shell', async ({
    page,
  }) => {
    const { saves } = trackRequests(page)
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(SAVE_URL, async (route) => {
      await gate
      await fulfillState(route, publishedDestination)
    })
    const stream = previewStream(page)
    await chooseJazz(page)
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await goTo(page, 'Library')
    const status = page.getByRole('region', { name: 'Playlist creation' })
    await expect(status.getByText('Creating your Mix')).toBeVisible()

    stream.release()
    await expect(status.getByText('Your Mix is ready · not saved yet')).toBeVisible()
    await status.getByRole('link', { name: 'Review playlist' }).click()
    await saveButton(page).click()
    await goTo(page, 'Stats')
    await expect(status.getByText('Saving your Mix to Spotify')).toBeVisible()

    release()
    await expect(status.getByText('Your Mix is saved to Spotify')).toBeVisible()
    await status.getByRole('link', { name: 'View playlist' }).click()
    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
    expect(saves).toHaveLength(1)
  })

  test('asks before another feature replaces an unsaved preview, and keeps it on cancel', async ({
    page,
  }) => {
    const { generations } = trackRequests(page)
    await page.route('**/api/artists/search**', (route) =>
      route.fulfill({
        json: { artists: [{ id: 'artist-1', name: 'Sade', imageUrl: null }] },
      }),
    )
    await generateJazzPreview(page)

    await goTo(page, 'Discover')
    await page.getByRole('combobox').fill('sade')
    await page.getByRole('option', { name: 'Sade' }).click()
    await page.getByRole('button', { name: 'Create playlist' }).click()

    const dialog = page.getByRole('dialog', { name: 'Replace your unsaved playlist?' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Keep playlist' }).click()
    await expect(dialog).toHaveCount(0)
    expect(generations).toHaveLength(1)

    await goTo(page, 'Mix')
    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
  })

  test('keeps the previous preview when a same-feature regeneration fails', async ({ page }) => {
    await generateJazzPreview(page)
    await page.unroute(MIX_URL)
    await page.route(MIX_URL, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/x-ndjson',
        body: `${JSON.stringify({ type: 'error', ...envelope(502, 'CATALOG_UNAVAILABLE') })}\n`,
      }),
    )

    await page.getByRole('button', { name: 'Try different settings' }).click()
    await page.getByRole('button', { name: 'Create again' }).click()
    await page.getByRole('button', { name: 'Replace playlist' }).click()

    await expect(
      page.getByText('We couldn’t create a new playlist. Your current playlist is still here.'),
    ).toBeVisible()
    await expect(saveButton(page)).toBeEnabled()
  })

  test('does not ask when navigating between pages with an unsaved preview', async ({ page }) => {
    await generateJazzPreview(page)

    for (const destination of ['Library', 'Stats', 'Mix'] as const) {
      await goTo(page, destination)
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
  })
})

test.describe('Spotify preview expiry', () => {
  const START = new Date('2026-10-30T12:00:00.000Z')
  const EXPIRES_AT = '2026-10-30T12:30:00.000Z'

  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: START })
    await mockAuthenticatedSession(page)
    await mockGenres(page)
    await mockEmptyLibrary(page)
  })

  async function previewWithExpiry(page: Page) {
    const stream = mockGenerationStream(page, MIX_URL, [
      generationProgress,
      { type: 'result', playlist: jazzPreview({ expiresAt: EXPIRES_AT }) },
    ])
    await chooseJazz(page)
    await page.getByRole('button', { name: 'Create playlist' }).click()
    stream.release()
    await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
  }

  test('expires an unsaved preview and generates it again from the stored settings', async ({
    page,
  }) => {
    const { saves, generations } = trackRequests(page)
    await previewWithExpiry(page)
    const firstBody = generations[0].postDataJSON()

    await page.clock.fastForward('31:00')

    await expect(page.getByRole('heading', { name: 'This playlist expired' })).toBeVisible()
    await expect(page.getByText(/The songs may change/).first()).toBeVisible()
    await expect(saveButton(page)).toHaveCount(0)

    await page.getByRole('button', { name: 'Create again' }).click()
    await expect.poll(() => generations.length).toBe(2)
    expect(generations[1].postDataJSON()).toEqual(firstBody)
    expect(saves).toHaveLength(0)
  })

  test('reports the outcome of a save that finishes after the preview expired', async ({ page }) => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(SAVE_URL, async (route) => {
      await gate
      await fulfillState(route, publishedDestination, { playlist: null })
    })
    await previewWithExpiry(page)

    await saveButton(page).click()
    await page.clock.fastForward('31:00')
    await expect(page.getByRole('button', { name: 'Saving to Spotify…' })).toBeVisible()
    release()

    await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
  })
})

test.describe('Spotify Discover preview and save', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedSession(page)
    await mockGenres(page)
    await mockEmptyLibrary(page)
    await page.route('**/api/artists/search**', (route) =>
      route.fulfill({
        json: { artists: [{ id: 'artist-1', name: 'Sade', imageUrl: null }] },
      }),
    )
    await page.route('**/api/tracks/search**', (route) =>
      route.fulfill({
        json: {
          tracks: [
            {
              id: 'track-9',
              name: 'Smooth Operator',
              artistId: 'artist-1',
              artistName: 'Sade',
              artists: [{ id: 'artist-1', name: 'Sade' }],
              albumName: 'Diamond Life',
              albumImageUrl: null,
              durationMs: 258_000,
              popularity: 70,
              uri: 'spotify:track:track-9',
              externalUrl: 'https://open.spotify.com/track/track-9',
            },
          ],
        },
      }),
    )
  })

  for (const seed of ['artist', 'track'] as const) {
    test(`previews and saves a Discover ${seed} playlist`, async ({ page }) => {
      const { saves, generations } = trackRequests(page)
      const stream = previewStream(page, DISCOVER_URL)
      await page.route(SAVE_URL, (route) => fulfillState(route, publishedDestination))
      await page.goto('/create/discover')
      if (seed === 'track') {
        await page.getByRole('radio', { name: 'Song', exact: true }).check({ force: true })
      }
      await page.getByRole('combobox').fill(seed === 'artist' ? 'sade' : 'smooth')
      await page
        .getByRole('option', { name: seed === 'artist' ? 'Sade' : /Smooth Operator/ })
        .click()
      await page.getByRole('button', { name: 'Create playlist' }).click()
      stream.release()

      await expect(page.getByText('Ready to review', { exact: true })).toBeVisible()
      expect(saves).toHaveLength(0)
      expect(generations[0].postDataJSON()).toMatchObject({
        kind: seed === 'artist' ? 'discover_artist' : 'discover_track',
      })
      expect(generations[0].postDataJSON()).not.toHaveProperty('persistToLibrary')

      await saveButton(page).click()
      await expect(page.getByRole('heading', { name: 'Saved to Spotify' })).toBeVisible()
      expect(saves).toHaveLength(1)
    })
  }
})
