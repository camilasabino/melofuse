import type { Page } from '@playwright/test'
import type {
  LatestSpotifyPreviewDto,
  PlaylistDetail,
  PlaylistSummary,
  UserUsageStats,
} from '@melofuse/contracts'
import { jazzPreview } from './playlists'

const MINUTE_MS = 60_000
const LAST_USED_AT = '2026-09-25T12:00:00.000Z'

function savedCreation(
  index: number,
  overrides: Partial<PlaylistSummary> = {},
): PlaylistSummary {
  const id = `saved-${index}`
  return {
    id,
    name: `Melofuse · Mix · The Lantern Cartel + Mira Vale ${index}`,
    kind: 'genre_mix',
    seedCount: 1,
    trackCount: 30,
    totalDurationMs: 6_120_000,
    hasCover: false,
    createdAt: '2026-09-25T12:00:00.000Z',
    publication: {
      state: 'available',
      spotifyUrl: `https://open.spotify.com/playlist/${id}`,
      checkedAt: '2026-09-25T12:00:00.000Z',
    },
    ...overrides,
  }
}

export const savedCreations = [
  savedCreation(1),
  savedCreation(2, { kind: 'discover_artist', name: 'Late night synthwave' }),
  savedCreation(3, {
    kind: 'discover_track',
    publication: {
      state: 'absent',
      spotifyUrl: null,
      checkedAt: '2026-09-25T12:00:00.000Z',
    },
  }),
  savedCreation(4),
  savedCreation(5),
  savedCreation(6),
]

export async function mockSavedCreations(page: Page): Promise<void> {
  await page.route(/\/api\/playlists(\?.*)?$/, (route) =>
    route.fulfill({
      json: {
        playlists: savedCreations,
        total: savedCreations.length,
        limit: 10,
        offset: 0,
      },
    }),
  )
  await page.route(/\/api\/playlists\/saved-\d+$/, (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop()
    const creation = savedCreations.find((saved) => saved.id === id)
    return route.fulfill({
      json: {
        ...creation,
        kind: 'genre_mix',
        description: '',
        generation: jazzPreview().playlist.generation,
      } as PlaylistDetail,
    })
  })
}

export async function mockUnsavedPreview(page: Page): Promise<void> {
  const { previewId, playlist } = jazzPreview()
  await page.route('**/api/previews/latest', (route) =>
    route.fulfill({
      json: {
        previewId,
        createdAt: new Date(Date.now() - 4 * MINUTE_MS).toISOString(),
        expiresAt: new Date(Date.now() + 25.5 * MINUTE_MS).toISOString(),
        playlist,
        request: {
          kind: 'genre_mix',
          genreIds: ['jazz'],
          popularity: 'balanced',
          tracksPerSeed: 1,
        },
      } as LatestSpotifyPreviewDto,
    }),
  )
}

export async function mockUsageStats(page: Page): Promise<void> {
  const seeds = ['The Lantern Cartel', 'Mira Vale', 'Northern Arcade'].map(
    (name, index) => ({ seedKey: `artist-${index}`, name, useCount: 9 - index, lastUsedAt: LAST_USED_AT }),
  )
  await page.route('**/api/stats', (route) =>
    route.fulfill({
      json: {
        artistMixCount: 14,
        genreMixCount: 8,
        uniqueArtists: 23,
        uniqueGenres: 11,
        topArtists: seeds,
        topGenres: [{ seedKey: 'jazz', name: 'Jazz', useCount: 6, lastUsedAt: LAST_USED_AT }],
      } satisfies UserUsageStats,
    }),
  )
  await page.route('**/api/stats/artist-images', (route) =>
    route.fulfill({ json: { images: {} } }),
  )
}
