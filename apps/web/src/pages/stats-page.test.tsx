import { render, screen } from '@testing-library/react'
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
