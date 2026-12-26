import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { LatestSpotifyPreviewDto } from '@melofuse/contracts'
import App from '@/App'
import {
  ACCEPTED_TERMS,
  jsonResponse,
  renderWithProviders,
  setAuthState,
  stubApi,
  testUser,
} from '@/test/app-harness'
import { clickThroughNavigation } from '@/test/click-through-navigation'
import { preloadAppRoutes } from '@/test/preload-app-routes'
import { jazzPreviewPlaylist, PREVIEW_ID } from '@/test/playlist-fixtures'
import { usePlaylistRunStore } from '@/stores/playlist-run-store'

const STORAGE_KEY = 'melofuse.spotifyPreview'
const LATEST = 'GET /api/previews/latest'
const STATE = `GET /api/previews/${PREVIEW_ID}`

function latestPreview(
  overrides: Partial<LatestSpotifyPreviewDto> = {},
): LatestSpotifyPreviewDto {
  return {
    previewId: PREVIEW_ID,
    createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    expiresAt: new Date(Date.now() + 25 * 60_000).toISOString(),
    playlist: jazzPreviewPlaylist,
    request: {
      kind: 'genre_mix',
      name: '',
      description: '',
      genreIds: ['jazz'],
      popularity: 'balanced',
      tracksPerSeed: 3,
      filters: {
        region: null,
        femaleVocals: false,
        releaseRange: null,
        excludeLive: false,
      },
      orderMode: 'random',
    },
    ...overrides,
  }
}

function renderApp(
  route: string,
  overrides: Parameters<typeof stubApi>[0] = {},
) {
  const latest = latestPreview()
  setAuthState(testUser)
  const api = stubApi({
    'GET /api/auth/me': () =>
      jsonResponse({ user: testUser, spotifyAccess: true, terms: ACCEPTED_TERMS }),
    [LATEST]: () => jsonResponse(latest),
    [STATE]: () =>
      jsonResponse({
        previewId: latest.previewId,
        expiresAt: latest.expiresAt,
        playlist: latest.playlist,
        destination: null,
      }),
    ...overrides,
  })
  renderWithProviders(<App />, { route })
  return api
}

function callsTo(api: ReturnType<typeof stubApi>, url: string) {
  return api.calls.filter((call) => call.url === url)
}

const offerName = { name: 'Resume your Fuselist' }

beforeAll(async () => {
  setAuthState(testUser)
  stubApi({
    'GET /api/auth/me': () =>
      jsonResponse({ user: testUser, spotifyAccess: true, terms: ACCEPTED_TERMS }),
  })
  await preloadAppRoutes(['/create', '/create/mix', '/create/discover'])
  vi.unstubAllGlobals()
})

describe('resuming the latest preview in a tab without a result', () => {
  afterEach(() => {
    usePlaylistRunStore.getState().discard()
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('offers it without loading it, then restores the original result', async () => {
    const user = userEvent.setup()
    const api = renderApp('/app')

    expect(await screen.findByRole('region', offerName)).toHaveTextContent('Expires in 25 min')
    expect(callsTo(api, `/api/previews/${PREVIEW_ID}`)).toHaveLength(0)
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()

    await clickThroughNavigation(user, screen.getByRole('button', { name: 'Resume' }))

    expect(
      await screen.findByRole('heading', { name: jazzPreviewPlaylist.name }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('region', offerName)).not.toBeInTheDocument()
    expect(sessionStorage.getItem(STORAGE_KEY)).toContain(PREVIEW_ID)
    expect(api.calls.filter((call) => call.method !== 'GET')).toHaveLength(0)
  })

  it('keeps the offer and explains a failed read where Resume was pressed', async () => {
    const user = userEvent.setup()
    renderApp('/app', { [STATE]: () => jsonResponse({}, 500) })

    await user.click(await screen.findByRole('button', { name: 'Resume' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t open it')
    expect(screen.getByRole('region', offerName)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resume' })).toBeEnabled()
  })

  it('is offered only on the matching create route', async () => {
    renderApp('/create/discover')

    await waitFor(() =>
      expect(usePlaylistRunStore.getState().resumeOffer).not.toBeNull(),
    )
    expect(screen.queryByRole('region', offerName)).not.toBeInTheDocument()
  })

  it('stays hidden for that preview once dismissed', async () => {
    const user = userEvent.setup()
    renderApp('/create/mix')

    await user.click(await screen.findByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('region', offerName)).not.toBeInTheDocument()
    expect(sessionStorage.getItem('melofuse.dismissedPreviewOffer')).toBe(PREVIEW_ID)
  })

  it('is not offered again after choosing to create another', async () => {
    const user = userEvent.setup()
    const api = renderApp('/create/mix')
    await user.click(await screen.findByRole('button', { name: 'Resume' }))

    await user.click(await screen.findByRole('button', { name: 'Create another' }))

    expect(sessionStorage.getItem('melofuse.dismissedPreviewOffer')).toBe(PREVIEW_ID)
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()

    cleanup()
    renderWithProviders(<App />, { route: '/create/mix' })

    await waitFor(() => expect(callsTo(api, '/api/previews/latest')).toHaveLength(2))
    await expect(screen.findByRole('region', offerName)).rejects.toThrow()
  })

  it('asks before another generation replaces the resumed preview', async () => {
    const user = userEvent.setup()
    const api = renderApp('/create/mix', {
      'POST /api/previews/discover': () => new Promise<Response>(() => {}),
    })
    await user.click(await screen.findByRole('button', { name: 'Resume' }))
    await user.click(
      await screen.findByRole('button', { name: /More actions for So What/ }),
    )
    const discover = screen.getByRole('menuitem', { name: 'Discover from this song' })
    await clickThroughNavigation(user, discover)
    const generate = await screen.findByRole('button', { name: 'Create Fuselist' })
    const resumedRun = usePlaylistRunStore.getState().run?.id

    await user.click(generate)
    const dialog = await screen.findByRole('dialog', {
      name: 'Replace your unsaved Fuselist?',
    })
    await user.click(within(dialog).getByRole('button', { name: 'Keep Fuselist' }))

    expect(usePlaylistRunStore.getState().run?.id).toBe(resumedRun)
    expect(callsTo(api, '/api/previews/discover')).toHaveLength(0)

    await user.click(generate)
    await user.click(await screen.findByRole('button', { name: 'Replace Fuselist' }))

    expect(callsTo(api, '/api/previews/discover')).toHaveLength(1)
    expect(usePlaylistRunStore.getState().run?.spec.feature).toBe('discover')
  })

  it.each([
    ['an API without the route', () => jsonResponse({ statusCode: 404, code: 'PREVIEW_NOT_FOUND', message: 'Not found' }, 404)],
    ['an unexpected payload', () => jsonResponse({ previewId: PREVIEW_ID }, 200)],
  ])('shows nothing and no error against %s', async (_name, answer) => {
    const api = renderApp('/create/mix', { [LATEST]: answer })

    await waitFor(() => expect(callsTo(api, '/api/previews/latest')).toHaveLength(1))

    expect(await screen.findByRole('button', { name: 'Create Fuselist' })).toBeInTheDocument()
    expect(screen.queryByRole('region', offerName)).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(usePlaylistRunStore.getState().resumeOffer).toBeNull()
    expect(callsTo(api, `/api/previews/${PREVIEW_ID}`)).toHaveLength(0)
  })

  it('is never asked for by a tab that already has its own result', async () => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 3,
        ownerId: testUser.id,
        feature: 'mix',
        request: latestPreview().request,
        previewId: PREVIEW_ID,
        expiresAt: latestPreview().expiresAt,
        title: 'My own tab',
        coverOption: true,
        saveAttempted: false,
        removedPositions: [],
      }),
    )
    const api = renderApp('/create/mix')

    expect(
      await screen.findByRole('heading', { name: 'My own tab' }),
    ).toBeInTheDocument()
    expect(callsTo(api, '/api/previews/latest')).toHaveLength(0)
  })

  it('is withdrawn when the tab starts its own run', async () => {
    renderApp('/create/mix')
    await screen.findByRole('region', offerName)

    usePlaylistRunStore.getState().begin({
      mode: 'spotify',
      feature: 'mix',
      request: latestPreview().request as never,
    })
    usePlaylistRunStore.getState().discard()

    await waitFor(() =>
      expect(screen.queryByRole('region', offerName)).not.toBeInTheDocument(),
    )
  })
})
