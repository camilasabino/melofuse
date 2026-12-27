import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  emptySelectionFilters,
  type GeneratedPlaylistDto,
} from '@melofuse/contracts'
import { DiscoverPlaylistForm } from '@/components/playlist/discover-playlist-form'
import { useLocaleStore } from '@/i18n/use-locale'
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

const SEARCH_DEBOUNCE_MS = 600

const TITLES = ['Cherish', 'Ascension', 'Vértigo', 'Orange Moon', 'Cranes', 'Rewind']
const id = (title: string) => title.toLowerCase().replaceAll(' ', '').replace('é', 'e')
const image = (title: string) => `https://i.scdn.co/image/${id(title)}`
const artist = (title: string) => `${title} Artist`

const catalogTracks = TITLES.map((title) => ({
  id: id(title),
  name: title,
  artistId: `${id(title)}-artist`,
  artistName: artist(title),
  durationMs: 200_000,
  popularity: 50,
  uri: `spotify:track:${id(title)}`,
  albumImageUrl: image(title),
}))

const storedSeed = (title: string) => ({
  id: id(title),
  name: title,
  artistId: `${id(title)}-artist`,
  artistName: artist(title),
})

const multiSeedPlaylist: GeneratedPlaylistDto = {
  ...guestJazzPlaylist,
  name: 'Melofuse · Discover · Cherish + 2',
  generation: {
    version: 2,
    exclusions: { artists: [], tracks: [] },
    targetDurationMinutes: null,
    kind: 'discover_track',
    targetTrackCount: 10,
    seed: storedSeed('Cherish'),
    additionalSeeds: [storedSeed('Ascension'), storedSeed('Vértigo')],
    filters: emptySelectionFilters(),
    popularity: 'balanced',
    orderMode: 'random',
  },
  seeds: TITLES.slice(0, 3).map((title) => ({
    type: 'track',
    ...storedSeed(title),
    albumImageUrl: image(title),
  })),
  tracks: jazzTracks,
}

function stubSearch(routes: Parameters<typeof stubApi>[0] = {}) {
  return stubApi({
    'GET /api/tracks/search': () => jsonResponse({ tracks: catalogTracks }),
    'POST /api/generate/discover': () =>
      ndjsonResponse({ type: 'result', playlist: multiSeedPlaylist }),
    ...routes,
  })
}

type User = ReturnType<typeof userEvent.setup>

const setupUser = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

const skipSearchDebounce = () => act(() => vi.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS))

async function renderSongForm(user: User, route = '/create/discover') {
  renderWithProviders(<DiscoverPlaylistForm />, { route })
  await user.click(screen.getByRole('radio', { name: 'Song' }))
}

const search = () => screen.getByRole('combobox', { name: 'Songs' })

async function pick(user: User, ...titles: string[]) {
  for (const title of titles) {
    await user.clear(search())
    await user.type(search(), 'so')
    await skipSearchDebounce()
    await user.click(
      (await screen.findByRole('option', { name: new RegExp(`^${title}`) }))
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

const openSong = (title: string) => `Open ${title} by ${artist(title)} in Spotify`

async function submittedBody(user: User, calls: ReturnType<typeof stubApi>['calls']) {
  await user.click(screen.getByRole('button', { name: 'Create playlist' }))
  await vi.waitFor(() => {
    expect(calls.some((call) => call.method === 'POST')).toBe(true)
  })
  return calls.find((call) => call.method === 'POST')!.body
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  sessionStorage.clear()
  useLocaleStore.getState().setLocale('en')
  usePlaylistRunStore.getState().discard()
  setAuthState(null)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('DiscoverPlaylistForm with several songs', () => {
  it('sends every song in the chosen order and credits each preset', async () => {
    const { calls } = stubSearch()
    const user = setupUser()
    await renderSongForm(user)

    await pick(user, 'Cherish')
    expect(screen.queryByText('Find related songs. The songs you pick stay out of the playlist.')).toBeNull()
    await pick(user, 'Ascension', 'Vértigo')

    expect(screen.getByText('Find related songs. The songs you pick stay out of the playlist.')).toBeVisible()
    expect(screen.getByText('3/5')).toBeVisible()
    expect(within(recipe()).getByText('based on your 3 songs')).toBeVisible()
    for (const title of TITLES.slice(0, 3)) {
      expect(screen.getByRole('link', { name: openSong(title) })).toHaveTextContent(title)
      expect(screen.getByText(artist(title))).toBeVisible()
    }
    expect(await submittedBody(user, calls)).toMatchObject({
      kind: 'discover_track',
      trackId: 'cherish',
      track: { id: 'cherish', name: 'Cherish' },
      additionalTracks: [
        { id: 'ascension', name: 'Ascension', albumImageUrl: image('Ascension') },
        { id: 'vertigo', name: 'Vértigo' },
      ],
      description: 'Around “Cherish”, “Ascension”, and “Vértigo”. Made with Melofuse.',
    })
  })

  it('keeps the single-song request unchanged and offers no artist limit', async () => {
    const { calls } = stubSearch()
    const user = setupUser()
    await renderSongForm(user)
    await pick(user, 'Cherish')

    expect(screen.queryByRole('spinbutton', { name: 'Artist limit for this playlist' })).toBeNull()
    const body = await submittedBody(user, calls)

    expect(body).not.toHaveProperty('additionalTracks')
    expect(body).not.toHaveProperty('maxArtists')
    expect(body).toMatchObject({
      trackId: 'cherish',
      description: 'Inspired by “Cherish” by Cherish Artist. Made with Melofuse.',
    })
  })

  it('stops at five songs and reopens the search after a removal', async () => {
    stubSearch()
    const user = setupUser()
    await renderSongForm(user)

    await pick(user, ...TITLES.slice(0, 5))

    expect(search()).toBeDisabled()
    expect(screen.getByText('Up to 5 songs. Remove one to add another.')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Remove Ascension' }))

    expect(search()).toBeEnabled()
    await vi.waitFor(() => expect(search()).toHaveFocus())
    expect(removeButtons()).toEqual([
      'Remove Cherish',
      'Remove Vértigo',
      'Remove Orange Moon',
      'Remove Cranes',
    ])

    await user.click(screen.getByRole('button', { name: 'Clear all' }))

    expect(removeButtons()).toEqual([])
    expect(screen.getByText('0/5')).toBeVisible()
  })

  it('shows every song of the result and replaces them when discovering from one', async () => {
    stubSearch()
    const user = setupUser()
    await renderSongForm(user)
    await pick(user, 'Cherish', 'Ascension', 'Vértigo')

    await user.click(screen.getByRole('button', { name: 'Create playlist' }))
    await screen.findByRole('heading', { name: multiSeedPlaylist.name })

    for (const title of TITLES.slice(0, 3)) {
      expect(screen.getByRole('link', { name: openSong(title) })).toHaveTextContent(title)
      expect(document.querySelector(`img[src="${image(title)}"]`)).not.toBeNull()
    }
    expect(screen.queryByText(/We couldn’t use/)).toBeNull()

    const next = jazzTracks[0]
    await user.click(
      screen.getByRole('button', { name: new RegExp(`^More actions for ${next.name} `) }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Discover from this song' }))

    await vi.waitFor(() => expect(removeButtons()).toEqual([`Remove ${next.name}`]))
    expect(screen.getByRole('heading', { name: multiSeedPlaylist.name })).toBeVisible()
  })

  it('rehydrates every song of a reused recipe with its artwork', async () => {
    setAuthState(testUser)
    const titles = TITLES.slice(0, 3)
    const { calls } = stubSearch({
      'GET /api/playlists/playlist-1': () =>
        jsonResponse({
          id: 'playlist-1',
          name: 'Evening discovery',
          kind: 'discover_track',
          generation: multiSeedPlaylist.generation,
          tracks: jazzTracks,
        }),
      'POST /api/catalog/artwork': () =>
        jsonResponse({
          artists: {},
          tracks: Object.fromEntries(titles.map((title) => [id(title), image(title)])),
        }),
      'POST /api/previews/discover': () =>
        ndjsonResponse({ type: 'result', playlist: jazzPreview() }),
    })
    const user = setupUser()
    renderWithProviders(<DiscoverPlaylistForm />, {
      route: '/create/discover?reuse=playlist-1',
    })

    const chips = await screen.findByRole('group', {
      name: 'Selected songs: Cherish, Ascension, Vértigo',
    })
    await vi.waitFor(() => {
      expect([...chips.querySelectorAll('li img')].map((node) => node.getAttribute('src'))).toEqual(
        titles.map(image),
      )
    })
    expect(
      calls.filter((call) => call.url === '/api/catalog/artwork').map((call) => call.body),
    ).toEqual([{ artistIds: [], trackIds: titles.map(id) }])

    await user.click(screen.getByRole('button', { name: 'Create playlist' }))
    await vi.waitFor(() => {
      expect(calls.some((call) => call.url === '/api/previews/discover')).toBe(true)
    })
    expect(
      calls.find((call) => call.url === '/api/previews/discover')!.body,
    ).toMatchObject({
      trackId: 'cherish',
      additionalTracks: [{ id: 'ascension' }, { id: 'vertigo' }],
    })
  })

  it.each([
    ['es', 'Canción', 'Canciones', 'En torno a «Cherish» y «Ascension». Creada con Melofuse.'],
    ['pt', 'Música', 'Músicas', 'Em torno de “Cherish” e “Ascension”. Criada com o Melofuse.'],
  ] as const)('localizes the description in %s', async (locale, mode, label, description) => {
    const { calls } = stubSearch()
    const user = setupUser()
    renderWithProviders(<DiscoverPlaylistForm />, { route: '/create/discover' })
    act(() => useLocaleStore.getState().setLocale(locale))
    await user.click(screen.getByRole('radio', { name: mode }))
    for (const title of ['Cherish', 'Ascension']) {
      await user.type(screen.getByRole('combobox', { name: label }), 'so')
      await skipSearchDebounce()
      await user.click(
        (await screen.findByRole('option', { name: new RegExp(`^${title}`) }))
          .firstElementChild!,
      )
    }

    await user.click(screen.getByRole('button', { name: /playlist/i }))

    await vi.waitFor(() => {
      expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
        description,
      })
    })
  })
})
