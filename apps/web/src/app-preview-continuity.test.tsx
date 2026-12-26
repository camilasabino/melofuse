import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/App'
import {
  ACCEPTED_TERMS,
  jsonResponse,
  renderWithProviders,
  setAuthState,
  stubApi,
  testUser,
} from '@/test/app-harness'
import { PREVIEW_ID } from '@/test/playlist-fixtures'
import { preloadAppRoutes } from '@/test/preload-app-routes'

const STORAGE_KEY = 'melofuse.spotifyPreview'

async function openAccountMenuWithPendingRestore(
  overrides: Parameters<typeof stubApi>[0],
) {
  const user = userEvent.setup()
  setAuthState(testUser)
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 3,
      ownerId: testUser.id,
      feature: 'mix',
      request: {
        kind: 'genre_mix',
        name: 'Jazz',
        description: '',
        genreIds: ['jazz'],
        popularity: 'balanced',
        tracksPerSeed: 1,
        orderMode: 'random',
      },
      previewId: PREVIEW_ID,
      expiresAt: '2099-01-01T00:00:00.000Z',
      title: 'Jazz',
      coverOption: true,
      saveAttempted: false,
      removedPositions: [],
    }),
  )
  stubApi({
    'GET /api/auth/me': () =>
      jsonResponse({
        user: testUser,
        spotifyAccess: true,
        terms: ACCEPTED_TERMS,
      }),
    [`GET /api/previews/${PREVIEW_ID}`]: () => new Promise<Response>(() => {}),
    ...overrides,
  })
  renderWithProviders(<App />, { route: '/create/mix' })
  await user.click(
    await screen.findByRole('button', {
      name: `Account menu: ${testUser.displayName}`,
    }),
  )
  return user
}

beforeAll(async () => {
  setAuthState(testUser)
  stubApi({})
  await preloadAppRoutes(['/create/mix'])
  vi.unstubAllGlobals()
})

describe('preview reference when the session is ended on purpose', () => {
  const announced = vi.fn()
  let otherTab: BroadcastChannel

  beforeEach(() => {
    announced.mockClear()
    otherTab = new BroadcastChannel('melofuse.sessionEnd')
    otherTab.addEventListener('message', announced)
  })

  afterEach(() => {
    otherTab.close()
    sessionStorage.clear()
    vi.unstubAllGlobals()
  })

  it('is cleared on logout and other tabs are told', async () => {
    const user = await openAccountMenuWithPendingRestore({
      'POST /api/auth/logout': () => jsonResponse({ ok: true }),
    })

    await user.click(screen.getByRole('menuitem', { name: 'Log out' }))

    await waitFor(() => expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull())
    await waitFor(() => expect(announced).toHaveBeenCalled())
  })

  it('is cleared on account deletion and other tabs are told', async () => {
    const user = await openAccountMenuWithPendingRestore({
      'DELETE /api/account': () => jsonResponse({ ok: true }),
    })

    await user.click(
      screen.getByRole('menuitem', {
        name: 'Disconnect Spotify and delete account…',
      }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Disconnect and delete' }),
    )

    await waitFor(() => expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull())
    await waitFor(() => expect(announced).toHaveBeenCalled())
  })
})
