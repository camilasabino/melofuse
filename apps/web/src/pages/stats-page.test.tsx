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
    expect(await screen.findByText('1 playlist')).toBeVisible()
    firstVisit.unmount()

    creations = 2
    visit()

    expect(await screen.findByText('2 playlists')).toBeVisible()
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

/* The API never ends a ranking page inside a tie. */
function rankingPage(list: Seed[], offset: number) {
  const end = offset + 10
  const last = list[end - 1]
  const tieEnd = last ? list.findLastIndex((seed) => seed.useCount === last.useCount) + 1 : end
  return list.slice(offset, tieEnd)
}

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
        topArtists: rankingPage(world.artists, 0),
        topGenres: rankingPage(world.genres, 0),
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
        items: rankingPage(list, offset),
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

type Section = Awaited<ReturnType<typeof rankingSection>>

/* A seed is a row of its own, or one name inside a tie. */
function seedRows(section: Section) {
  return section.getAllByRole('listitem').filter((row) => row.querySelector('li') === null)
}

function ranks(section: Section) {
  return section
    .getAllByRole('listitem')
    .filter((row) => row.parentElement?.tagName === 'OL')
    .map((row) => Number(row.firstElementChild?.textContent))
}

const descending = (length: number) =>
  Array.from({ length }, (_, index) => length - index)

describe('StatsPage rankings', () => {
  beforeEach(() => {
    useLocaleStore.setState({ locale: 'en' })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('opens each ranking with ten rows and the rest of the last tie', async () => {
    const { requested } = stubRankings()
    renderPage()

    const artists = await rankingSection('Top artists')
    const genres = await rankingSection('Top genres')

    expect(seedRows(artists)).toHaveLength(12)
    expect(seedRows(genres)).toHaveLength(12)
    expect(genres.queryByRole('button')).toBeNull()
    expect(requested('/api/stats/rankings')).toEqual([])
  })

  it('offers no more rows when a ranking has ten or fewer', async () => {
    stubRankings({ genres: seeds('Genre', [2, 1]) })
    renderPage()

    const genres = await rankingSection('Top genres')

    expect(genres.queryByRole('button')).toBeNull()
  })

  it('reaches every artist without touching genres', async () => {
    const { requested } = stubRankings()
    const user = userEvent.setup()
    const { container } = renderPage()
    const artists = await rankingSection('Top artists')
    const genres = await rankingSection('Top genres')

    expect(ranks(artists)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])

    await user.click(
      artists.getByRole('button', { name: 'Show more positions: artists' }),
    )

    await waitFor(() => expect(seedRows(artists)).toHaveLength(16))
    expect(ranks(artists)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(artists.queryByRole('button')).toBeNull()
    expect(artists.getByRole('status')).toHaveTextContent(
      '16 of 16 artists loaded',
    )
    expect(seedRows(genres)).toHaveLength(12)
    expect(genres.getByRole('status')).toBeEmptyDOMElement()
    expect(requested('/api/stats/rankings')).toEqual([
      '/api/stats/rankings?kind=artist&offset=12',
    ])
    await waitFor(() =>
      expect(
        container.querySelector('img[src="https://i.scdn.co/image/Artist16"]'),
      ).not.toBeNull(),
    )
    expect(requested('/api/stats/artist-images')).toEqual([
      '/api/stats/artist-images',
      '/api/stats/artist-images?offset=10',
      '/api/stats/artist-images?offset=12',
    ])
  })

  it('keeps focus on the button while rows remain, then moves it to the first new row', async () => {
    stubRankings({ genres: seeds('Genre', descending(23)) })
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')
    const button = genres.getByRole('button', { name: 'Show more positions: genres' })

    await user.click(button)
    await waitFor(() =>
      expect(seedRows(genres)).toHaveLength(20),
    )

    expect(button).toHaveFocus()

    await user.keyboard('{Enter}')
    await waitFor(() =>
      expect(seedRows(genres)).toHaveLength(23),
    )

    expect(seedRows(genres)[20]).toHaveFocus()
  })

  it('keeps the loaded rows when a page fails, and retries it', async () => {
    const { world } = stubRankings({
      genres: seeds('Genre', descending(23)),
    })
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')
    const artists = await rankingSection('Top artists')

    for (const rowsBefore of [10, 20]) {
      world.failingPages = 1
      await user.click(
        genres.getByRole('button', { name: 'Show more positions: genres' }),
      )

      expect(await genres.findByRole('alert')).toHaveTextContent(
        'Couldn’t load more genres.',
      )
      expect(seedRows(genres)).toHaveLength(rowsBefore)
      expect(artists.queryByRole('alert')).toBeNull()

      await user.click(
        genres.getByRole('button', {
          name: 'Try again: show more genres',
        }),
      )
      await waitFor(() =>
        expect(seedRows(genres).length).toBeGreaterThan(
          rowsBefore,
        ),
      )
      expect(genres.queryByRole('alert')).toBeNull()
    }
  })

  it('keeps the first ten and offers no more when the API has no rankings endpoint', async () => {
    const { world } = stubRankings({ genres: seeds('Genre', descending(12)) })
    world.hasRankingsEndpoint = false
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')

    await user.click(
      genres.getByRole('button', { name: 'Show more positions: genres' }),
    )

    await waitFor(() => expect(genres.queryByRole('button')).toBeNull())
    expect(seedRows(genres)).toHaveLength(10)
    expect(genres.queryByRole('alert')).toBeNull()
    expect(seedRows(genres)[9]).toHaveFocus()
  })

  it('folds a large tie under one rank, count and bar', async () => {
    stubRankings({ genres: seeds('Genre', [5, ...Array<number>(9).fill(2)]) })
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')

    expect(ranks(genres)).toEqual([1, 2])
    expect(seedRows(genres)).toHaveLength(7)
    expect(genres.getByText('9 genres')).toBeVisible()
    expect(genres.getAllByText('2 playlists')).toHaveLength(1)

    const more = genres.getByRole('button', { name: 'Show 3 more at position 2' })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    await user.click(more)

    expect(seedRows(genres)).toHaveLength(10)
    const fewer = genres.getByRole('button', { name: 'Show fewer at position 2' })
    expect(fewer).toHaveAttribute('aria-expanded', 'true')
    expect(fewer).toHaveFocus()
    await user.click(fewer)

    expect(seedRows(genres)).toHaveLength(7)
  })

  it('shows a tie whole when folding would hide one or two names', async () => {
    stubRankings({ genres: seeds('Genre', Array<number>(8).fill(2)) })
    renderPage()

    const genres = await rankingSection('Top genres')

    expect(seedRows(genres)).toHaveLength(8)
    expect(genres.queryByRole('button')).toBeNull()
  })

  it('counts a tie whole from the start, and offers no positions when none follow', async () => {
    const { requested } = stubRankings({ genres: seeds('Genre', Array<number>(16).fill(1)) })
    renderPage()
    const genres = await rankingSection('Top genres')

    expect(genres.getByText('16 genres')).toBeVisible()
    expect(seedRows(genres)).toHaveLength(6)
    expect(genres.getAllByRole('button')).toHaveLength(1)
    expect(
      genres.getByRole('button', { name: 'Show 10 more at position 1' }),
    ).toBeVisible()
    expect(requested('/api/stats/rankings')).toEqual([])
  })

  it('keeps the names of a tie and the next positions under separate controls', async () => {
    const { requested } = stubRankings({
      genres: seeds('Genre', [5, ...Array<number>(12).fill(3), 2, 1]),
    })
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')

    await user.click(genres.getByRole('button', { name: 'Show 6 more at position 2' }))

    expect(seedRows(genres)).toHaveLength(13)
    expect(ranks(genres)).toEqual([1, 2])
    expect(requested('/api/stats/rankings')).toEqual([])

    await user.click(genres.getByRole('button', { name: 'Show fewer at position 2' }))
    await user.click(genres.getByRole('button', { name: 'Show more positions: genres' }))

    await waitFor(() => expect(ranks(genres)).toEqual([1, 2, 3, 4]))
    expect(genres.getByText('12 genres')).toBeVisible()
    expect(seedRows(genres)).toHaveLength(9)
    expect(requested('/api/stats/rankings')).toEqual([
      '/api/stats/rankings?kind=genre&offset=13',
    ])
    await waitFor(() =>
      expect(genres.getByText('Genre 14').closest('li')).toHaveFocus(),
    )
  })

  it('opens a very large tie in batches, and folds it at any point', async () => {
    stubRankings({ genres: seeds('Genre', Array<number>(30).fill(1)) })
    const user = userEvent.setup()
    renderPage()
    const genres = await rankingSection('Top genres')
    const toggle = genres.getByRole('button', { name: 'Show 12 more at position 1' })

    await user.click(toggle)
    expect(seedRows(genres)).toHaveLength(18)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(genres.getByRole('button', { name: 'Show fewer at position 1' }))
    expect(seedRows(genres)).toHaveLength(6)
    expect(toggle).toHaveFocus()

    await user.click(toggle)
    await user.click(toggle)
    expect(seedRows(genres)).toHaveLength(30)
    expect(toggle).toHaveAccessibleName('Show fewer at position 1')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveFocus()
  })

  it('asks for the photos of a tie only as its names appear', async () => {
    const { requested } = stubRankings({ artists: seeds('Artist', Array<number>(40).fill(1)) })
    const user = userEvent.setup()
    const { container } = renderPage()
    const artists = await rankingSection('Top artists')

    await waitFor(() =>
      expect(requested('/api/stats/artist-images')).toEqual(['/api/stats/artist-images']),
    )

    await user.click(artists.getByRole('button', { name: 'Show 12 more at position 1' }))

    await waitFor(() =>
      expect(
        container.querySelector('img[src="https://i.scdn.co/image/Artist18"]'),
      ).not.toBeNull(),
    )
    expect(requested('/api/stats/artist-images')).toEqual([
      '/api/stats/artist-images',
      '/api/stats/artist-images?offset=10',
    ])
  })

  it('leaves the empty state after a reset, asking for no further pages', async () => {
    const { requested } = stubRankings()
    const user = userEvent.setup()
    renderPage()
    const artists = await rankingSection('Top artists')
    await user.click(
      artists.getByRole('button', { name: 'Show more positions: artists' }),
    )
    await waitFor(() => expect(seedRows(artists)).toHaveLength(16))
    const pagesBeforeReset = requested('/api/stats/rankings')
    const imagesBeforeReset = requested('/api/stats/artist-images')

    await user.click(screen.getByRole('button', { name: 'Reset stats' }))
    await user.click(screen.getByRole('button', { name: 'Reset' }))

    expect(
      await screen.findByText('No playlists counted yet'),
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
      artists.getByRole('button', { name: 'Show more positions: artists' }),
    )

    expect(
      await screen.findByText('No playlists counted yet'),
    ).toBeVisible()
    expect(requested('/api/stats/rankings')).toHaveLength(1)
  })
})
