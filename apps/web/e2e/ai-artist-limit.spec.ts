import type { Page } from '@playwright/test'
import type { AiIntentSummary, AiSessionStateDto } from '@melofuse/contracts'
import { expect, test } from './fixtures/test'
import { mockGuestSession } from './fixtures/api-mocks'
import {
  AI_REVIEW_ACCESS_KEY,
  AI_REVIEW_PROMPT,
  AI_REVIEW_SESSION_ID,
  clarificationState,
  reviewIntent,
  reviewedState,
} from './fixtures/ai-sessions'

const locales = [
  {
    code: 'es',
    label: 'Límite de artistas',
    adjusted: 'Hasta 12 artistas (pediste 20)',
    unused: 'No se usa aquí',
    clarification: 'Descubrir necesita al menos 2 artistas en el resultado.',
    option: 'Usar hasta 2 artistas',
  },
  {
    code: 'pt',
    label: 'Limite de artistas',
    adjusted: 'Até 12 artistas (você pediu 20)',
    unused: 'Não se usa aqui',
    clarification: 'O Descobrir precisa de pelo menos 2 artistas no resultado.',
    option: 'Usar até 2 artistas',
  },
]

const discoverIntent: AiIntentSummary = {
  ...reviewIntent,
  kind: 'discover_artist',
  maxArtists: 12,
  requestedMaxArtists: 20,
}

async function restore(
  page: Page,
  locale: string,
  state: AiSessionStateDto,
  prompt = AI_REVIEW_PROMPT,
) {
  const stored = JSON.stringify({
    sessionId: AI_REVIEW_SESSION_ID,
    accessKey: AI_REVIEW_ACCESS_KEY,
    prompt,
    playlistTitle: null,
    removedPositions: [],
    curatedResult: null,
  })
  await page.addInitScript(
    ({ code, session }) => {
      localStorage.setItem('melofuse.locale', code)
      sessionStorage.setItem('melofuse.aiSession', session)
    },
    { code: locale, session: stored },
  )
  await mockGuestSession(page)
  await page.route(`**/api/ai/sessions/${AI_REVIEW_SESSION_ID}`, (route) =>
    route.fulfill({ json: state }),
  )
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/create/ai')
}

async function expectNoHorizontalOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true)
}

test.describe('Create with AI artist limit at 320 px', () => {
  for (const copy of locales) {
    test(`shows the applied and the requested limit (${copy.code})`, async ({ page }) => {
      await restore(page, copy.code, reviewedState(discoverIntent))

      await expect(page.getByText(copy.label, { exact: true })).toBeVisible()
      await expect(page.getByText(copy.adjusted, { exact: true })).toBeVisible()
      await expectNoHorizontalOverflow(page)
    })

    test(`says a mix does not use the limit (${copy.code})`, async ({ page }) => {
      await restore(page, copy.code, reviewedState({ ...reviewIntent, maxArtists: 5 }))

      await expect(page.getByText(copy.label, { exact: true })).toBeVisible()
      await expect(page.getByText(copy.unused, { exact: true })).toBeVisible()
      await expectNoHorizontalOverflow(page)
    })

    test(`asks for at least two artists (${copy.code})`, async ({ page }) => {
      const sessionState: AiSessionStateDto = {
        ...clarificationState(),
        clarification: {
          reason: 'artist_limit_under_minimum',
          seedType: null,
          limit: 2,
          names: [],
          unsupportedConstraints: [],
          options: [{ id: 'set_max_artists:2', type: 'set_max_artists', maxArtists: 2 }],
        },
      }
      await restore(page, copy.code, sessionState, 'Discover music like Radiohead, only one artist')

      await expect(page.getByText(copy.clarification)).toBeVisible()
      await expect(page.getByRole('button', { name: copy.option })).toBeVisible()
      await expectNoHorizontalOverflow(page)
    })
  }
})
