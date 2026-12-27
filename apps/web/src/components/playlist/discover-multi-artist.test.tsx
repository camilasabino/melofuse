import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  emptySelectionFilters,
  type GeneratedPlaylistDto,
} from '@melofuse/contracts'
import { DiscoverPlaylistForm } from '@/components/playlist/discover-playlist-form'
import { usePlaylistRunStore } from '@/stores/playlist-run-store'
import {
  jsonResponse,
  ndjsonResponse,
  renderWithProviders,
  setAuthState,
  stubApi,
  testUser,
} from '@/test/app-harness'
import { guestJazzPlaylist, jazzPreview, jazzTracks } from '@/test/playlist-fixtures'

const NAMES = ['Sade', 'Maxwell', 'Ismael Serrano', 'Erykah Badu', 'Solange', 'Kelela']
const id = (name: string) => name.toLowerCase().replaceAll(' ', '')
const image = (name: string) => `https://i.scdn.co/image/${id(name)}`

const multiSeedPlaylist: GeneratedPlaylistDto = {
  ...guestJazzPlaylist,
  name: 'Melofuse · Discover · Sade + 2',
  generation: {
    version: 2,
    exclusions: { artists: [], tracks: [] },
    targetDurationMinutes: null,
    kind: 'discover_artist',
    targetTrackCount: 10,
    seed: { id: 'sade', name: 'Sade', imageUrl: image('Sade') },
    additionalSeeds: [
      { id: 'maxwell', name: 'Maxwell' },
      { id: 'ismaelserrano', name: 'Ismael Serrano' },
    ],
    filters: emptySelectionFilters(),
    popularity: 'balanced',
    orderMode: 'random',
  },
  seeds: NAMES.slice(0, 3).map((name) => ({
    type: 'artist',
    id: id(name),
    name,
    imageUrl: image(name),
  })),
  tracks: jazzTracks,
}

function stubSearch(routes: Parameters<typeof stubApi>[0] = {}) {
  return stubApi({
    'GET /api/artists/search': () =>
      jsonResponse({
        artists: NAMES.map((name) => ({ id: id(name), name, imageUrl: image(name) })),
      }),
    'POST /api/generate/discover': () =>
      ndjsonResponse({ type: 'result', playlist: multiSeedPlaylist }),
    ...routes,
  })
}

type User = ReturnType<typeof userEvent.setup>

function renderForm(route = '/create/discover') {
  renderWithProviders(<DiscoverPlaylistForm />, { route })
}

const search = () => screen.getByRole('combobox', { name: 'Artists' })

async function pick(user: User, ...names: string[]) {
  for (const name of names) {
    await user.clear(search())
    await user.type(search(), 'ar')
    await user.click(
      (await screen.findByRole('option', { name: new RegExp(`^${name}`) }))
        .firstElementChild!,
    )
  }
}

const recipe = () =>
  screen.getByRole('heading', { name: 'Your recipe' }).closest('section') as HTMLElement

const removeButtons = () =>
  screen.queryAllByRole('button', { name: /^Remove / }).map((button) =>
    button.getAttribute('aria-label'),
  )

async function submittedBody(user: User, calls: ReturnType<typeof stubApi>['calls']) {
  await user.click(screen.getByRole('button', { name: 'Create playlist' }))
  await vi.waitFor(() => {
    expect(calls.some((call) => call.method === 'POST')).toBe(true)
  })
  return calls.find((call) => call.method === 'POST')!.body
}

beforeEach(() => {
  sessionStorage.clear()
  usePlaylistRunStore.getState().discard()
  setAuthState(null)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('DiscoverPlaylistForm with several artists', () => {
  it('sends every seed in the chosen order and links each preset to Spotify', async () => {
    const { calls } = stubSearch()
    const user = userEvent.setup()
    renderForm()

    await pick(user, 'Sade')
    expect(screen.queryByText('Find music by related artists. Your picks stay out of the playlist.')).toBeNull()
    await pick(user, 'Maxwell', 'Ismael Serrano')

    expect(screen.getByText('Find music by related artists. Your picks stay out of the playlist.')).toBeVisible()
    expect(screen.getByText('3/5')).toBeVisible()
    expect(within(recipe()).getByText('based on your 3 artists')).toBeVisible()
    for (const name of NAMES.slice(0, 3)) {
      expect(
        screen.getByRole('link', { name: `Open ${name} in Spotify` }),
      ).toHaveTextContent(name)
    }
    expect(await submittedBody(user, calls)).toMatchObject({
      kind: 'discover_artist',
      artistId: 'sade',
      artist: { id: 'sade', name: 'Sade', imageUrl: image('Sade') },
      additionalArtistIds: ['maxwell', 'ismaelserrano'],
      description: 'Inspired by Sade, Maxwell, and Ismael Serrano. Made with Melofuse.',
    })
  })

  it('keeps the single-seed request unchanged', async () => {
    const { calls } = stubSearch()
    const user = userEvent.setup()
    renderForm()
    await pick(user, 'Sade')

    const body = await submittedBody(user, calls)

    expect(body).not.toHaveProperty('additionalArtistIds')
    expect(body).toMatchObject({ description: 'Inspired by Sade. Made with Melofuse.' })
  })

  it('stops at five artists and reopens the search after a removal', async () => {
    stubSearch()
    const user = userEvent.setup()
    renderForm()

    await pick(user, ...NAMES.slice(0, 5))

    expect(search()).toBeDisabled()
    expect(screen.getByText('Up to 5 artists. Remove one to add another.')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Remove Maxwell' }))

    expect(search()).toBeEnabled()
    await vi.waitFor(() => expect(search()).toHaveFocus())
    expect(removeButtons()).toEqual([
      'Remove Sade',
      'Remove Ismael Serrano',
      'Remove Erykah Badu',
      'Remove Solange',
    ])

    await user.click(screen.getByRole('button', { name: 'Clear all' }))

    expect(removeButtons()).toEqual([])
    expect(screen.getByText('0/5')).toBeVisible()
  })

  it('keeps the chips while the Song seed is selected', async () => {
    stubSearch()
    const user = userEvent.setup()
    renderForm()
    await pick(user, 'Sade', 'Maxwell')

    await user.click(screen.getByRole('radio', { name: 'Song' }))
    expect(removeButtons()).toEqual([])
    await user.click(screen.getByRole('radio', { name: 'Artist' }))

    expect(removeButtons()).toEqual(['Remove Sade', 'Remove Maxwell'])
  })

  it('shows every seed of the result with the artwork of the preview seeds', async () => {
    stubSearch()
    const user = userEvent.setup()
    renderForm()
    await pick(user, 'Sade', 'Maxwell', 'Ismael Serrano')

    await user.click(screen.getByRole('button', { name: 'Create playlist' }))

    const stack = await screen.findByRole('img', {
      name: 'Sade, Maxwell, Ismael Serrano',
    })
    expect([...stack.querySelectorAll('img')].map((node) => node.src)).toEqual(
      NAMES.slice(0, 3).map(image),
    )
    expect(screen.queryByText(/We couldn’t use/)).toBeNull()
  })

  it('rehydrates every seed of a reused recipe in order', async () => {
    setAuthState(testUser)
    const { calls } = stubSearch({
      'GET /api/playlists/playlist-1': () =>
        jsonResponse({
          id: 'playlist-1',
          name: 'Evening discovery',
          kind: 'discover_artist',
          generation: multiSeedPlaylist.generation,
          tracks: jazzTracks,
        }),
      'POST /api/playlists/recipe-artwork': () =>
        jsonResponse({ artists: { maxwell: image('Maxwell') }, tracks: {} }),
      'POST /api/previews/discover': () =>
        ndjsonResponse({ type: 'result', playlist: jazzPreview() }),
    })
    const user = userEvent.setup()
    renderForm('/create/discover?reuse=playlist-1')

    await screen.findByRole('button', { name: 'Remove Ismael Serrano' })
    expect(removeButtons()).toEqual([
      'Remove Sade',
      'Remove Maxwell',
      'Remove Ismael Serrano',
    ])
    await user.click(screen.getByRole('button', { name: 'Create playlist' }))
    await vi.waitFor(() => {
      expect(calls.some((call) => call.url === '/api/previews/discover')).toBe(true)
    })

    expect(
      calls.find((call) => call.url === '/api/previews/discover')!.body,
    ).toMatchObject({
      artistId: 'sade',
      additionalArtistIds: ['maxwell', 'ismaelserrano'],
    })
  })
})
