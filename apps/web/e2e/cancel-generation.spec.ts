import type { AiSessionStateDto } from '@melofuse/contracts'
import {
  AI_REVIEW_ACCESS_KEY,
  AI_REVIEW_PROMPT,
  AI_REVIEW_SESSION_ID,
  reviewedState,
  routeAiAttempt,
} from './fixtures/ai-sessions'
import {
  mockAuthenticatedSession,
  mockGenres,
  mockGuestSession,
  mockNoLatestPreview,
  mockPendingGeneration,
} from './fixtures/api-mocks'
import { expect, test } from './fixtures/test'

const SESSION_URL = `**/api/ai/sessions/${AI_REVIEW_SESSION_ID}`

test.use({ viewport: { width: 390, height: 844 } })

test('Cancel is on screen during a Mix and closes its request', async ({ page }) => {
  await mockAuthenticatedSession(page)
  await mockNoLatestPreview(page)
  await mockGenres(page)
  mockPendingGeneration(page, '**/api/previews/mix')
  await page.goto('/create/mix')
  await page.getByRole('radio', { name: 'Genres' }).check({ force: true })
  await page.getByRole('button', { name: 'Jazz', exact: true }).click()
  await page.getByRole('button', { name: 'Create playlist' }).click()

  const cancel = page.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeInViewport({ ratio: 1 })
  const closed = page.waitForEvent('requestfailed', (request) =>
    request.url().includes('/api/previews/mix'),
  )
  await cancel.click()
  await closed

  await expect(page.getByText('Creating your playlist')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Create playlist' })).toBeEnabled()
})

test('Cancel is on screen during Create with AI and keeps the request that was read', async ({
  page,
}) => {
  await mockGuestSession(page)
  const session: AiSessionStateDto = reviewedState()
  const cancelled: unknown[] = []
  await page.route('**/api/ai/sessions', (route) =>
    route.fulfill({
      status: 201,
      json: {
        ...session,
        accessKey: AI_REVIEW_ACCESS_KEY,
        execution: undefined,
        destination: undefined,
        preservation: undefined,
        refinement: undefined,
      },
    }),
  )
  await page.route(SESSION_URL, (route) => route.fulfill({ json: session }))
  await page.route(`${SESSION_URL}/cancel`, (route) => {
    cancelled.push(route.request().postDataJSON())
    return route.fulfill({ status: 204 })
  })
  await routeAiAttempt(page, 'generate', () => undefined)
  await page.goto('/create/ai')
  await page.getByRole('textbox', { name: 'Playlist request' }).fill(AI_REVIEW_PROMPT)
  await page.getByRole('button', { name: 'Review request' }).click()
  await page.getByRole('button', { name: 'Create playlist' }).click()

  await expect(page.getByRole('heading', { name: 'Creating your playlist…' })).toBeFocused()
  const cancel = page.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeInViewport({ ratio: 1 })
  await cancel.click()

  await expect(page.getByRole('heading', { name: 'Here’s what we heard' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create playlist' })).toBeEnabled()
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(cancelled).toEqual([{ attemptId: expect.any(String) }])
})
