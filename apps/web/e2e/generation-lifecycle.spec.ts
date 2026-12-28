import { redactQaUrl } from './fixtures/qa-redaction'
import { expect, test } from './fixtures/test'
import { goTo } from './fixtures/navigation'
import {
  mockAuthenticatedSession,
  mockEmptyLibrary,
  mockEmptyUsageStats,
  mockGenerationStream,
  mockGenres,
} from './fixtures/api-mocks'
import { generationProgress, jazzPreview } from './fixtures/playlists'

test.describe('Spotify generation across navigation', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedSession(page)
    await mockGenres(page)
    await mockEmptyLibrary(page)
    await mockEmptyUsageStats(page)
  })

  test('keeps a running Mix visible in the shell, finishes once, and restores the result on Mix', async ({
    page,
  }) => {
    const generation = mockGenerationStream(page, '**/api/previews/mix', [
      generationProgress,
      { type: 'result', playlist: jazzPreview() },
    ])
    const generationRequests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/previews/mix')) {
        generationRequests.push(redactQaUrl(request.url()))
      }
    })

    await page.goto('/create/mix')
    await page
      .getByRole('group', { name: 'Artists or genres' })
      .getByText('Genres', { exact: true })
      .click()
    await page.getByRole('button', { name: /Jazz/ }).click()
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await expect(page.getByRole('heading', { name: 'Creating your playlist' })).toBeVisible()

    await goTo(page, 'Library')
    await expect(page.getByRole('heading', { name: 'Your Library' })).toBeVisible()

    const status = page.getByRole('region', { name: 'Playlist creation' })
    await expect(status.getByText('Creating your Mix')).toBeVisible()
    await expect(status.getByRole('link', { name: 'View progress' })).toBeVisible()

    await page.setViewportSize({ width: 390, height: 500 })
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect
      .poll(async () => {
        const card = await status.boundingBox()
        const footer = await page.locator('footer').boundingBox()
        return card!.y - (footer!.y + footer!.height)
      })
      .toBeGreaterThanOrEqual(8)
    await expect(status).toBeInViewport({ ratio: 1 })

    generation.release()
    await expect(status.getByText('Your Mix is ready · not saved yet')).toBeVisible()

    await status.getByRole('link', { name: 'Review playlist' }).click()
    await expect(page).toHaveURL(/\/create\/mix$/)
    await expect(
      page.getByRole('heading', { name: 'Melofuse · Mix · Jazz' }),
    ).toBeVisible()
    await expect(status).toHaveCount(0)

    await goTo(page, 'Stats')
    await goTo(page, 'Mix')
    await expect(
      page.getByRole('heading', { name: 'Melofuse · Mix · Jazz' }),
    ).toBeVisible()
    await expect(status).toHaveCount(0)
    expect(generationRequests).toHaveLength(1)
  })

  test('does not recover a generation that was still running when the page was refreshed', async ({
    page,
  }) => {
    mockGenerationStream(page, '**/api/previews/mix', [])

    await page.goto('/create/mix')
    await page
      .getByRole('group', { name: 'Artists or genres' })
      .getByText('Genres', { exact: true })
      .click()
    await page.getByRole('button', { name: /Jazz/ }).click()
    await page.getByRole('button', { name: 'Create playlist' }).click()
    await expect(page.getByRole('heading', { name: 'Creating your playlist' })).toBeVisible()

    await page.reload()

    await expect(page.getByRole('heading', { name: 'What goes into your mix?' })).toBeVisible()
    await expect(page.getByText('Ready to review')).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Playlist creation' })).toHaveCount(0)
  })
})
