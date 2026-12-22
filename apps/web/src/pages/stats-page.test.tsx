import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useLocaleStore } from '@/i18n/use-locale'
import { jsonResponse, stubApi } from '@/test/app-harness'
import { StatsPage } from './stats-page'

function statsWith(genreMixCount: number) {
  return {
    artistMixCount: 0,
    genreMixCount,
    uniqueArtists: 0,
    uniqueGenres: 1,
    topArtists: [],
    topGenres: [
      {
        seedKey: 'jazz',
        name: 'Jazz',
        useCount: genreMixCount,
        lastUsedAt: '2026-12-22T00:00:00.000Z',
      },
    ],
  }
}

describe('StatsPage', () => {
  beforeEach(() => {
    useLocaleStore.setState({ locale: 'en' })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reads fresh stats on the next visit, even while the cache is not stale', async () => {
    let creations = 1
    stubApi({ 'GET /api/stats': () => jsonResponse(statsWith(creations)) })
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: 30_000, retry: false } },
    })
    const visit = () =>
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <StatsPage />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    const firstVisit = visit()
    expect(await screen.findByText('1 Fuselist')).toBeVisible()
    firstVisit.unmount()

    creations = 2
    visit()

    expect(await screen.findByText('2 Fuselists')).toBeVisible()
  })
})

function seeds(prefix: string, counts: number[]) {
  return counts.map((useCount, index) => ({
    seedKey: `${prefix}${index + 1}`,
    name: `${prefix} ${index + 1}`,
    useCount,
    lastUsedAt: '2026-12-22T00:00:00.000Z',
  }))
}

const SIXTEEN_ARTISTS = [9, 8, 8, 7, 6, 5, 5, 4, 3, 2, 2, 2, 1, 1, 1, 1]
const TWELVE_GENRES = [4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1]

type Seed = ReturnType<typeof seeds>[number]

function stubRankings({
  artists = seeds('Artist', SIXTEEN_ARTISTS),
  genres = seeds('Genre', TWELVE_GENRES),
}: { artists?: Seed[]; genres?: Seed[] } = {}) {
  const world = {
    artists,
    genres,
    failingPages: 0,
    hasRankingsEndpoint: true,
  }
  const offsetOf = (url: string) =>
    Number(new URL(url, 'http://api.test').searchParams.get('offset') ?? 0)

  const api = stubApi({
    'GET /api/stats': () =>
      jsonResponse({
        artistMixCount: world.artists.length > 0 ? 1 : 0,
        genreMixCount: world.genres.length > 0 ? 1 : 0,
        uniqueArtists: world.artists.length,
        uniqueGenres: world.genres.length,
        topArtists: world.artists.slice(0, 10),
        topGenres: world.genres.slice(0, 10),
      }),
    'GET /api/stats/rankings': ({ url }) => {
      if (!world.hasRankingsEndpoint) {
        return jsonResponse(
          { statusCode: 404, code: 'NOT_FOUND', message: 'Cannot GET' },
          404,
        )
      }
      if (world.failingPages > 0) {
        world.failingPages -= 1
        return jsonResponse({ code: 'INTERNAL', message: 'boom' }, 500)
      }
      const list = url.includes('kind=artist') ? world.artists : world.genres
      const offset = offsetOf(url)
      return jsonResponse({
        items: list.slice(offset, offset + 10),
        total: list.length,
      })
    },
    'GET /api/stats/artist-images': ({ url }) => {
      const offset = offsetOf(url)
      return jsonResponse({
        images: Object.fromEntries(
          world.artists
            .slice(offset, offset + 10)
            .map(({ seedKey }) => [
              seedKey,
              `https://i.scdn.co/image/${seedKey}`,
            ]),
        ),
      })
    },
    'DELETE /api/stats': () => {
      world.artists = []
      world.genres = []
      return jsonResponse({ ok: true })
    },
  })

  const requested = (path: string) =>
    api.calls
      .filter((call) => call.method === 'GET' && call.url.startsWith(path))
      .map((call) => call.url)

  return { world, requested }
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function rankingSection(title: string) {
  const heading = await screen.findByRole('heading', { name: title })
  return within(heading.closest('section')!)
}

function ranksOf(rows: HTMLElement[]) {
  return rows.map((row) => Number(row.firstElementChild?.textContent))
}

describe('StatsPage rankings', () => {
  beforeEach(() => {
    useLocaleStore.setState({ locale: 'en' })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows ten rows of each ranking without asking for more', async () => {
    const { requested } = stubRankings()
    renderPage()

    const artists = await rankingSection('Top artists')
    const genres = await rankingSection('Top genres')

    expect(artists.getAllByRole('listitem')).toHaveLength(10)
    expect(genres.getAllByRole('listitem')).toHaveLength(10)
    expect(requested('/api/stats/rankings')).toEqual([])
  })

  it('offers no more rows when a ranking has ten or fewer', async () => {
    stubRankings({ genres: seeds('Genre', [2, 1]) })
    renderPage()

    const genres = await rankingSection('Top genres')

    expect(genres.queryByRole('button')).toBeNull()
  })

  it('reaches every artist, ranking ties across pages, without touching genres', async () => {
    const { requested } = stubRankings()
    const user = userEvent.setup()
    const { container } = renderPage()
    const artists = await rankingSection('Top artists')
    const genres = await rankingSection('Top genres')

    await user.click(
      artists.getByRole('button', { name: 'Show more artists' }),
    )

    await waitFor(() =>
      expect(artists.getAllByRole('listitem')).toHaveLength(16),
    )
    expect(ranksOf(artists.getAllByRole('listitem'))).toEqual([
      1, 2, 2, 4, 5, 6, 6, 8, 9, 10, 10, 10, 13, 13, 13, 13,
    ])
    expect(artists.queryByRole('button')).toBeNull()
    expect(artists.getByRole('status')).toHaveTextContent(
      '16 of 16 artists shown',
    )
    expect(genres.getAllByRole('listitem')).toHaveLength(10)
    expect(genres.getByRole('status')).toBeEmptyDOMElement()
    expect(requested('/api/stats/rankings')).toEqual([
      '/api/stats/rankings?kind=artist&offset=10',
    ])
    await waitFor(() =>
      expect(
        container.querySelector('img[src="https://i.scdn.co/image/Artist16"]'),
      ).not.toBeNull(),
    )
    expect(requested('/api/stats/artist-images')).toEqual([
      '/api/stats/artist-images',
      '/api/stats/artist-images?offset=10',
    ])
  })

  it('keeps focus on the button while rows remain, then moves it to the first new row', async () => {
    stubRankings({ genres: seeds('Genre', Array<number>(23).fill(1)) })
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')
    const button = genres.getByRole('button', { name: 'Show more genres' })

    await user.click(button)
    await waitFor(() =>
      expect(genres.getAllByRole('listitem')).toHaveLength(20),
    )

    expect(button).toHaveFocus()

    await user.keyboard('{Enter}')
    await waitFor(() =>
      expect(genres.getAllByRole('listitem')).toHaveLength(23),
    )

    expect(genres.getAllByRole('listitem')[20]).toHaveFocus()
  })

  it('keeps the loaded rows when a page fails, and retries it', async () => {
    const { world } = stubRankings({
      genres: seeds('Genre', Array<number>(23).fill(1)),
    })
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')
    const artists = await rankingSection('Top artists')

    for (const rowsBefore of [10, 20]) {
      world.failingPages = 1
      await user.click(
        genres.getByRole('button', { name: 'Show more genres' }),
      )

      expect(await genres.findByRole('alert')).toHaveTextContent(
        'Couldn’t load more genres.',
      )
      expect(genres.getAllByRole('listitem')).toHaveLength(rowsBefore)
      expect(artists.queryByRole('alert')).toBeNull()

      await user.click(
        genres.getByRole('button', {
          name: 'Try again: show more genres',
        }),
      )
      await waitFor(() =>
        expect(genres.getAllByRole('listitem').length).toBeGreaterThan(
          rowsBefore,
        ),
      )
      expect(genres.queryByRole('alert')).toBeNull()
    }
  })

  it('keeps the first ten and offers no more when the API has no rankings endpoint', async () => {
    const { world } = stubRankings()
    world.hasRankingsEndpoint = false
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')

    await user.click(
      genres.getByRole('button', { name: 'Show more genres' }),
    )

    await waitFor(() => expect(genres.queryByRole('button')).toBeNull())
    expect(genres.getAllByRole('listitem')).toHaveLength(10)
    expect(genres.queryByRole('alert')).toBeNull()
    expect(genres.getAllByRole('listitem')[9]).toHaveFocus()
  })

  it('leaves the empty state after a reset, asking for no further pages', async () => {
    const { requested } = stubRankings()
    const user = userEvent.setup()
    renderPage()
    const artists = await rankingSection('Top artists')
    await user.click(
      artists.getByRole('button', { name: 'Show more artists' }),
    )
    await waitFor(() =>
      expect(artists.getAllByRole('listitem')).toHaveLength(16),
    )
    const pagesBeforeReset = requested('/api/stats/rankings')
    const imagesBeforeReset = requested('/api/stats/artist-images')

    await user.click(screen.getByRole('button', { name: 'Reset stats' }))
    await user.click(screen.getByRole('button', { name: 'Reset' }))

    expect(
      await screen.findByText('Your sound will show up here'),
    ).toBeVisible()
    expect(screen.queryByRole('listitem')).toBeNull()
    expect(requested('/api/stats/rankings')).toEqual(pagesBeforeReset)
    expect(requested('/api/stats/artist-images')).toEqual(imagesBeforeReset)
  })

  it('reloads the overview when the stats were reset somewhere else', async () => {
    const { world, requested } = stubRankings()
    const user = userEvent.setup()
    renderPage()
    const artists = await rankingSection('Top artists')

    world.artists = []
    world.genres = []
    await user.click(
      artists.getByRole('button', { name: 'Show more artists' }),
    )

    expect(
      await screen.findByText('Your sound will show up here'),
    ).toBeVisible()
    expect(requested('/api/stats/rankings')).toHaveLength(1)
  })
})
