import type { Page } from '@playwright/test'
import { expect, test } from './fixtures/test'
import { mockAuthenticatedSession, mockEmptyLibrary } from './fixtures/api-mocks'

const WIDTHS = [320, 390, 768, 1024, 1440]
const TITLE = 'While My Guitar Gently Weeps - Remastered 2009'
const CREDIT = 'The Beatles'

const track = {
  id: 'track1',
  name: TITLE,
  artistId: 'artist1',
  artistName: CREDIT,
  artists: [{ name: CREDIT }],
  albumName: 'Synthetic Album',
  durationMs: 285_000,
  popularity: 0,
  uri: 'spotify:track:track1',
  externalUrl: 'https://open.spotify.com/track/track1',
  explicit: true,
}

async function selectTrackSeed(page: Page) {
  await page.goto('/create/discover')
  await page.getByText('Song', { exact: true }).click()
  await page.getByRole('combobox').fill('While My Guitar')
  await page.getByRole('option').first().click()
}

test.describe('Discover selected seed', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthenticatedSession(page)
    await mockEmptyLibrary(page)
    await page.route(/\/api\/tracks\/search/, (route) =>
      route.fulfill({ json: { tracks: [track] } }),
    )
  })

  test('keeps the artwork clear of the remove key on the narrowest upright strip', async ({ page }) => {
    await page.route(/\/api\/tracks\/search/, (route) =>
      route.fulfill({ json: { tracks: [{ ...track, name: 'Glass Harbour' }] } }),
    )
    await page.setViewportSize({ width: 640, height: 900 })
    await selectTrackSeed(page)

    const artwork = (await page.locator('.preset-art > *').boundingBox())!
    const remove = (await page.getByRole('button', { name: 'Remove Glass Harbour' }).boundingBox())!
    expect(artwork.x + artwork.width).toBeLessThanOrEqual(remove.x + 1)
  })

  for (const width of WIDTHS) {
    test(`shows the full title and credit at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 })
      await selectTrackSeed(page)

      const remove = page.getByRole('button', { name: `Remove ${TITLE}` })
      await expect(remove).toBeVisible()
      const fieldset = page.locator('fieldset').filter({ has: remove })
      const texts = [
        fieldset.locator('p').filter({ has: page.getByRole('link') }),
        fieldset.getByText(CREDIT, { exact: true }),
      ]
      for (const text of texts) {
        await expect(text).toBeVisible()
        expect(
          await text.evaluate((node) => ({
            fitsHorizontally: node.scrollWidth <= node.clientWidth + 1,
            ellipsis: getComputedStyle(node).textOverflow === 'ellipsis',
          })),
        ).toEqual({ fitsHorizontally: true, ellipsis: false })
      }

      await expect(fieldset.getByRole('img', { name: 'Explicit' })).toBeVisible()
      const link = fieldset.getByRole('link')
      await expect(link).toHaveCount(1)
      await expect(link).toHaveText(TITLE)
      await expect(link).toHaveAccessibleName(`Open ${TITLE} by ${CREDIT} in Spotify`)
      await expect(link).toHaveAttribute('href', track.externalUrl)
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      await expect(fieldset.getByRole('img', { name: 'Content from Spotify', exact: true })).toHaveCount(1)
      await expect(
        remove.locator('xpath=..').getByRole('button'),
      ).toHaveCount(1)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    })
  }
})
