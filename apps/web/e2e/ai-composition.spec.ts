import type { Page } from '@playwright/test'
import type { AiSessionStateDto } from '@melofuse/contracts'
import { expect, test } from './fixtures/test'
import { mockGuestSession } from './fixtures/api-mocks'
import {
  AI_CLARIFICATION_PROMPT,
  AI_REVIEW_ACCESS_KEY,
  AI_REVIEW_PROMPT,
  AI_REVIEW_SESSION_ID,
  clarificationState,
  reviewedState,
} from './fixtures/ai-sessions'

const locales = [
  { code: 'en', submit: 'Review request', create: 'Create Fuselist' },
  { code: 'es', submit: 'Revisar pedido', create: 'Crear Fuselist' },
  { code: 'pt', submit: 'Revisar pedido', create: 'Criar Fuselist' },
]

async function openAi(
  page: Page,
  viewport: { width: number; height: number },
  {
    state,
    locale = 'en',
    prompt = AI_REVIEW_PROMPT,
  }: { state?: AiSessionStateDto; locale?: string; prompt?: string } = {},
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
      if (session) {
        sessionStorage.setItem('melofuse.aiSession', session)
      }
    },
    { code: locale, session: state ? stored : null },
  )
  await mockGuestSession(page)
  await page.route(`**/api/ai/sessions/${AI_REVIEW_SESSION_ID}`, (route) =>
    route.fulfill({ json: state }),
  )
  await page.setViewportSize(viewport)
  await page.goto('/create/ai')
}

async function expectNoOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0)
}

test.describe('Create with AI composition', () => {
  for (const { code, submit, create } of locales) {
    test(`keeps the main key compact and in reach at 320px in ${code}`, async ({ page }) => {
      await openAi(page, { width: 320, height: 844 }, { locale: code })
      const dock = page.locator('[data-action-dock]')
      await expect(dock.getByRole('button', { name: submit })).toBeInViewport({ ratio: 1 })
      expect((await dock.boundingBox())!.height).toBeLessThanOrEqual(76)
      await expectNoOverflow(page)
    })

    test(`reviews the request at 320px in ${code}`, async ({ page }) => {
      await openAi(page, { width: 320, height: 844 }, { state: reviewedState(), locale: code })
      const dock = page.locator('[data-action-dock]')
      const action = dock.getByRole('button', { name: create })
      await expect(action).toBeInViewport({ ratio: 1 })
      expect(await action.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
      expect((await dock.boundingBox())!.height).toBeLessThanOrEqual(88)
      await expectNoOverflow(page)
    })
  }

  test('puts the open question first on a phone, without a docked key', async ({ page }) => {
    await openAi(
      page,
      { width: 390, height: 844 },
      { state: clarificationState(), prompt: AI_CLARIFICATION_PROMPT },
    )

    await expect(page.getByRole('button', { name: 'Mix these artists instead' })).toBeInViewport({
      ratio: 1,
    })
    await expect(page.locator('[data-action-dock]')).toHaveCount(0)
  })

  test('places the question beside the request on a desktop', async ({ page }) => {
    await openAi(
      page,
      { width: 1440, height: 900 },
      { state: clarificationState(), prompt: AI_CLARIFICATION_PROMPT },
    )

    const question = page.getByRole('heading', { name: 'One thing to confirm' })
    await expect(question).toBeVisible()
    const request = (await page.getByRole('textbox', { name: 'Playlist request' }).boundingBox())!
    expect((await question.boundingBox())!.x).toBeGreaterThan(request.x + request.width)
  })
})
