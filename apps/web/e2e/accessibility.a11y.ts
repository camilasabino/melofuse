import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import {
  AI_REVIEW_ACCESS_KEY,
  AI_REVIEW_PROMPT,
  AI_REVIEW_SESSION_ID,
  reviewedState,
} from './fixtures/ai-sessions'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockGenerationStream,
  mockGenres,
  mockGuestSession,
  mockNoLatestPreview,
  mockRestrictedSession,
} from './fixtures/api-mocks'
import { generationProgress, jazzPreview } from './fixtures/playlists'
import {
  mockSavedCreations,
  mockUnsavedPreview,
  mockUsageStats,
} from './fixtures/saved-creations'
import { expect, test } from './fixtures/test'

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const SPOTIFY_PLAYER = 'iframe'

async function expectNoViolations(page: Page) {
  await page.waitForFunction('document.fonts.status === "loaded"')
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .exclude(SPOTIFY_PLAYER)
    .analyze()
  const summary = violations.flatMap(({ id, impact, nodes }) =>
    nodes.map((node) => `${impact} ${id}: ${node.target.join(' ')}`),
  )

  expect(summary).toEqual([])
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('landing', async ({ page }) => {
  await mockGuestSession(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expectNoViolations(page)
})

for (const way of ['Discover', 'Create with AI']) {
  test(`landing with ${way} open`, async ({ page }) => {
    await mockGuestSession(page)
    await page.goto('/')
    await page.getByRole('tab', { name: new RegExp(`^${way}`) }).click()
    await expect(page.getByRole('tabpanel', { name: way })).toBeVisible()

    await expectNoViolations(page)
  })
}

test('create home', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockNoLatestPreview(page)
  await mockEmptyLibrary(page)
  await page.goto('/create')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expectNoViolations(page)
})

test('mix with its fuselist', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockNoLatestPreview(page)
  await mockGenres(page)
  const generation = mockGenerationStream(page, '**/api/previews/mix', [
    generationProgress,
    { type: 'result', playlist: jazzPreview() },
  ])
  await page.goto('/create/mix')
  await page.getByRole('radio', { name: 'Genres' }).check({ force: true })
  await page.getByRole('button', { name: 'Jazz', exact: true }).click()
  await page.getByRole('button', { name: 'Create playlist' }).click()
  generation.release()
  await expect(page.getByRole('tab').first()).toBeVisible()

  await expectNoViolations(page)
})

test('melofusing', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockNoLatestPreview(page)
  await mockGenres(page)
  mockGenerationStream(page, '**/api/previews/mix', [])
  await page.goto('/create/mix')
  await page.getByRole('radio', { name: 'Genres' }).check({ force: true })
  await page.getByRole('button', { name: 'Jazz', exact: true }).click()
  await page.getByRole('button', { name: 'Create playlist' }).click()
  await expect(page.locator('[data-part="hub"]').first()).toBeVisible()

  await expectNoViolations(page)
})

test('discover', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockNoLatestPreview(page)
  await page.goto('/create/discover')
  await expect(page.getByRole('combobox').first()).toBeVisible()

  await expectNoViolations(page)
})

test('create with ai review', async ({ page }) => {
  await mockGuestSession(page)
  const stored = JSON.stringify({
    sessionId: AI_REVIEW_SESSION_ID,
    accessKey: AI_REVIEW_ACCESS_KEY,
    prompt: AI_REVIEW_PROMPT,
    playlistTitle: null,
    removedPositions: [],
    curatedResult: null,
  })
  await page.addInitScript({
    content: `sessionStorage.setItem('melofuse.aiSession', ${JSON.stringify(stored)})`,
  })
  await page.route(`**/api/ai/sessions/${AI_REVIEW_SESSION_ID}`, (route) =>
    route.fulfill({ json: reviewedState() }),
  )
  await page.goto('/create/ai')
  await expect(page.locator('#ai-summary-title')).toBeVisible()

  await expectNoViolations(page)
})

test('library', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockEmptyLibrary(page)
  await page.goto('/library')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expectNoViolations(page)
})

test('create home with unfinished work and saved creations', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockUnsavedPreview(page)
  await mockSavedCreations(page)
  await page.goto('/create')
  await expect(page.getByRole('region', { name: 'Resume your playlist' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Recently saved' })).toBeVisible()

  await expectNoViolations(page)
})

test('library with open cases', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockSavedCreations(page)
  await page.goto('/library')
  await page.getByRole('button', { name: /View recipe for/ }).first().click()
  await page.getByRole('button', { name: /View recipe for Late night/ }).click()
  await expect(page.locator('.fact-rows')).toHaveCount(2)

  await expectNoViolations(page)
})

test('stats', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockUsageStats(page)
  await page.goto('/stats')
  await expect(page.getByRole('heading', { name: 'Top artists' })).toBeVisible()

  await expectNoViolations(page)
})

test('library while selecting', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockSavedCreations(page)
  await page.goto('/library')
  await page.getByRole('button', { name: 'Select', exact: true }).click()
  await page.getByRole('button', { name: /^Select Late night/ }).click()
  await expect(page.getByText('1 selected')).toBeVisible()

  await expectNoViolations(page)
})

test('artist search results', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockNoLatestPreview(page)
  await page.route(/\/api\/artists\/search/, (route) =>
    route.fulfill({ json: { artists: [{ id: 'sade', name: 'Sade', imageUrl: null }] } }),
  )
  await page.goto('/create/discover')
  await page.getByRole('combobox', { name: 'Artists' }).fill('Sade')
  await expect(page.getByRole('option', { name: 'Sade' })).toBeVisible()

  await expectNoViolations(page)
})

for (const path of ['/terms', '/privacy', '/spotify-access']) {
  test(`document page ${path}`, async ({ page }) => {
    await mockGuestSession(page)
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    await expectNoViolations(page)
  })
}

test('account menu', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockNoLatestPreview(page)
  await mockEmptyLibrary(page)
  await page.goto('/create')
  await page.getByRole('button', { name: /^Account menu/ }).click()
  await expect(page.getByRole('menuitemcheckbox', { name: /Save recipe to Library/ })).toBeVisible()

  await expectNoViolations(page)
})

test('language menu', async ({ page }) => {
  await mockGuestSession(page)
  await page.goto('/privacy')
  await page.getByRole('button', { name: /^Language/ }).click()
  await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeVisible()

  await expectNoViolations(page)
})

test('restricted spotify access', async ({ page }) => {
  await mockRestrictedSession(page)
  await page.goto('/create/mix')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await expectNoViolations(page)
})
