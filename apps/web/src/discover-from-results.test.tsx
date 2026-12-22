import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { emptySelectionFilters, type GeneratedPlaylistDto } from '@melofuse/contracts'
import App from '@/App'
import {
  forgetVerifiedRoutes,
  verifyRoutesLoadable,
} from '@/lib/runtime-recovery/route-preflight'
import { usePlaylistRunStore } from '@/stores/playlist-run-store'
import {
  ACCEPTED_TERMS,
  jsonResponse,
  pendingNdjsonResponse,
  renderWithProviders,
  setAuthState,
  stubApi,
  testUser,
  type FetchCall,
  type PendingNdjsonStream,
} from '@/test/app-harness'
import {
  AI_ACCESS_KEY,
  AI_PROMPT,
  AI_SESSION_ID,
  aiGeneration,
  aiTracks,
  generatedAiSessionState,
} from '@/test/ai-session-fixtures'
import {
  cleanAvailabilityResult,
  emptyLibraryPage,
  guestJazzPlaylist,
  jazzPreview,
  jazzTracks,
  PREVIEW_ID,
  previewState,
  publishedDestination,
} from '@/test/playlist-fixtures'

vi.mock('@/lib/playlist-cover', () => ({
  renderPlaylistCoverBase64: vi.fn().mockResolvedValue('cover-data'),
}))

type User = ReturnType<typeof userEvent.setup>

const mixGeneration: GeneratedPlaylistDto['generation'] = {
  version: 2,
  exclusions: { artists: ['Coldplay'], tracks: [] },
  targetDurationMinutes: 60,
  kind: 'genre_mix',
  tracksPerSeed: 3,
  seeds: [{ id: 'jazz', name: 'Jazz' }],
  filters: { ...emptySelectionFilters(), excludeLive: true },
  popularity: 'rarities',
  orderMode: 'random',
}

const mixPlaylist = { ...guestJazzPlaylist, generation: mixGeneration, tracks: jazzTracks }
const mixPreview = jazzPreview({ playlist: { ...jazzPreview().playlist!, ...mixPlaylist } })

const discoverPlaylist: GeneratedPlaylistDto = {
  ...guestJazzPlaylist,
  name: 'Melofuse · Discover · Sade',
  generation: {
    version: 2,
    exclusions: { artists: [], tracks: [] },
    targetDurationMinutes: null,
    kind: 'discover_artist',
    targetTrackCount: 30,
    seed: { id: 'artist-1', name: 'Sade' },
    filters: emptySelectionFilters(),
    popularity: 'balanced',
    orderMode: 'random',
  },
  seeds: [{ type: 'artist', id: 'artist-1', name: 'Sade' }],
}
const { transfer: _transfer, ...discoverPreviewPlaylist } = discoverPlaylist

function stubRoutes(overrides: Parameters<typeof stubApi>[0] = {}) {
  const streams: PendingNdjsonStream[] = []
  const stream = (_call: unknown, signal?: AbortSignal) => {
    const next = pendingNdjsonResponse(signal)
    streams.push(next)
    return next.response
  }
  const api = stubApi({
    'GET /api/genres': () => jsonResponse({ genres: [{ id: 'jazz', name: 'Jazz' }] }),
    'GET /api/artists/search': () =>
      jsonResponse({ artists: [{ id: 'artist-1', name: 'Sade', imageUrl: null }] }),
    'GET /api/playlists': () => jsonResponse(emptyLibraryPage),
    'POST /api/playlists/availability': () => jsonResponse(cleanAvailabilityResult),
    'GET /api/player/devices': () => jsonResponse({ devices: [] }),
    'POST /api/previews/mix': stream,
    'POST /api/previews/discover': stream,
    'POST /api/generate/mix': stream,
    'POST /api/generate/discover': stream,
    ...overrides,
  })
  return { ...api, streams }
}

function deliver(stream: PendingNdjsonStream, playlist: unknown) {
  stream.push({ type: 'result', playlist })
  stream.close()
}

async function generateJazzMix(user: User, streams: PendingNdjsonStream[], result: unknown) {
  await user.click(await screen.findByRole('radio', { name: 'Genres' }))
  await user.click(await screen.findByRole('button', { name: /Jazz/ }))
  await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))
  await screen.findByText('Melofusing your songs')
  await act(async () => deliver(streams.at(-1)!, result))
  await screen.findByRole('button', { name: /More actions for So What/ })
}

async function generateSadeDiscover(
  user: User,
  streams: PendingNdjsonStream[],
  result: unknown,
) {
  await user.type(await screen.findByRole('combobox'), 'sade')
  await user.click((await screen.findByRole('option', { name: 'Sade' })).firstElementChild!)
  await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))
  await screen.findByText('Melofusing your songs')
  await act(async () => deliver(streams.at(-1)!, result))
  await screen.findByRole('button', { name: /More actions for So What/ })
}

async function discoverFrom(user: User, song: string, item: string) {
  await user.click(screen.getByRole('button', { name: new RegExp(`More actions for ${song}`) }))
  const menuItem = screen.getByRole('menuitem', { name: item })
  await act(async () => {
    fireEvent.click(menuItem)
  })
}

function seedChip(name: string) {
  return screen.findByRole('group', { name: new RegExp(name) })
}

function requestsTo(calls: FetchCall[], pattern: RegExp) {
  return calls.filter((call) => pattern.test(call.url))
}

const GENERATION = /^\/api\/(previews|generate)\/(mix|discover)$/
const PROVIDER_LOOKUP = /\/api\/(artists|tracks|playlists\/recipe-artwork|recipes)/
const ARTWORK = /^\/api\/catalog\/artwork$/
const COLTRANE_PHOTO = 'https://i.scdn.co/image/coltrane'

function coltraneArtwork() {
  return jsonResponse({ artists: { 'artist-2': COLTRANE_PHOTO }, tracks: {} })
}

// Loads every lazy chunk and resolves App's React.lazy wrappers up front, so the
// assertions below never race a cold import against the findBy timeout.
beforeAll(async () => {
  await verifyRoutesLoadable()
  forgetVerifiedRoutes()
  setAuthState(testUser)
  stubRoutes()
  for (const route of ['/create/mix', '/create/discover', '/create/ai']) {
    let unmount = () => {}
    await act(async () => {
      ;({ unmount } = renderWithProviders(<App />, { route }))
    })
    unmount()
  }
  vi.unstubAllGlobals()
})

beforeEach(() => {
  sessionStorage.clear()
  setAuthState(testUser)
})

afterEach(() => {
  usePlaylistRunStore.getState().discard()
  sessionStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Discover from a Mix result', () => {
  it('prefills the artist without generating and returns to the untouched result', async () => {
    const user = userEvent.setup()
    const { calls, streams } = stubRoutes()
    const { router } = renderWithProviders(<App />, { route: '/create/mix' })
    await generateJazzMix(user, streams, mixPreview)
    await user.click(screen.getByRole('button', { name: 'Edit songs' }))
    await user.click(screen.getByRole('button', { name: /^Remove Second Light/ }))
    await user.click(screen.getByRole('button', { name: 'Done editing' }))
    const before = calls.length

    await discoverFrom(user, 'So What', 'Discover from John Coltrane')

    const chip = await seedChip('John Coltrane')
    await waitFor(() => expect(chip).toHaveFocus())
    expect(screen.getByRole('radio', { name: 'Artist' })).toBeChecked()
    expect(
      screen.getByText(/John Coltrane is your starting point/),
    ).toHaveAttribute('aria-live', 'polite')
    expect(router.state.location.search).toBe('')
    expect(router.state.location.state).toEqual({ origin: { kind: 'mix', runId: 1 } })
    expect(requestsTo(calls.slice(before), GENERATION)).toEqual([])
    expect(requestsTo(calls.slice(before), PROVIDER_LOOKUP)).toEqual([])

    await user.click(screen.getByRole('link', { name: 'Back to your Mix' }))

    expect(await screen.findByText('1 song removed')).toBeVisible()
    expect(screen.getByText('Fuselist · not saved yet')).toBeVisible()
    expect(requestsTo(calls, GENERATION)).toHaveLength(1)
  })

  it('looks up the photo of an artist the result had no image for', async () => {
    const user = userEvent.setup()
    const { calls, streams } = stubRoutes({ 'POST /api/catalog/artwork': coltraneArtwork })
    renderWithProviders(<App />, { route: '/create/mix' })
    await generateJazzMix(user, streams, mixPreview)

    await discoverFrom(user, 'So What', 'Discover from John Coltrane')

    const chip = await seedChip('John Coltrane')
    await waitFor(() =>
      expect(chip.querySelector('li img')).toHaveAttribute('src', COLTRANE_PHOTO),
    )
    expect(requestsTo(calls, ARTWORK).map((call) => call.body)).toEqual([
      { artistIds: ['artist-2'], trackIds: [] },
    ])
    expect(requestsTo(calls, GENERATION)).toHaveLength(1)
  })

  it.each([
    ['the lookup fails', () => jsonResponse({ statusCode: 500, code: 'ERROR', message: 'x' }, 500)],
    ['the image does not load', coltraneArtwork],
  ])('keeps the initial and still generates when %s', async (_case, artwork) => {
    const user = userEvent.setup()
    const { calls, streams } = stubRoutes({ 'POST /api/catalog/artwork': artwork })
    renderWithProviders(<App />, { route: '/create/mix' })
    await generateJazzMix(user, streams, mixPreview)

    await discoverFrom(user, 'So What', 'Discover from John Coltrane')
    const chip = await seedChip('John Coltrane')
    await waitFor(() => expect(requestsTo(calls, ARTWORK)).toHaveLength(1))
    if (artwork === coltraneArtwork) {
      await waitFor(() => expect(chip.querySelector('li img')).not.toBeNull())
      fireEvent.error(chip.querySelector('li img')!)
    }
    await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))
    await user.click(await screen.findByRole('button', { name: 'Replace Fuselist' }))

    expect(chip.querySelector('li img')).toBeNull()
    expect(within(chip).getByText('J')).toBeInTheDocument()
    expect(requestsTo(calls, /discover$/).map((call) => call.body)).toMatchObject([
      { kind: 'discover_artist', artistId: 'artist-2' },
    ])
  })

  it('reuses the photo the result already had', async () => {
    const user = userEvent.setup()
    const { calls, streams } = stubRoutes({ 'POST /api/catalog/artwork': coltraneArtwork })
    renderWithProviders(<App />, { route: '/create/discover' })
    await generateSadeDiscover(user, streams, {
      ...jazzPreview(),
      playlist: {
        ...discoverPreviewPlaylist,
        seeds: [
          { type: 'artist', id: 'artist-2', name: 'John Coltrane', imageUrl: COLTRANE_PHOTO },
        ],
      },
    })

    await discoverFrom(user, 'So What', 'Discover from John Coltrane')

    const chip = await seedChip('John Coltrane')
    expect(chip.querySelector('li img')).toHaveAttribute('src', COLTRANE_PHOTO)
    expect(requestsTo(calls, ARTWORK)).toEqual([])
  })

  it('carries popularity, order and supported filters, and confirms before replacing', async () => {
    const user = userEvent.setup()
    const { calls, streams } = stubRoutes()
    renderWithProviders(<App />, { route: '/create/mix' })
    await generateJazzMix(user, streams, mixPreview)

    await discoverFrom(user, 'So What', 'Discover from this song')
    await seedChip('So What')
    await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))

    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'Your Mix isn’t saved to Spotify yet',
    )
    expect(requestsTo(calls, /discover$/)).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Replace Fuselist' }))

    const body = requestsTo(calls, /discover$/)[0].body
    expect(body).toMatchObject({
      kind: 'discover_track',
      trackId: 'track-1',
      track: {
        id: 'track-1',
        name: 'So What',
        artistId: 'artist-1',
        artistName: 'Miles Davis',
        albumImageUrl: null,
        uri: 'spotify:track:track-1',
        durationMs: 545_000,
        popularity: 0,
      },
      popularity: 'rarities',
      orderMode: 'random',
      filters: { excludeLive: true },
      targetTrackCount: 10,
      targetDurationMinutes: null,
      exclusions: { artists: [], tracks: [] },
    })
    expect(body).not.toHaveProperty('maxArtists')
    expect(screen.queryByRole('link', { name: 'Back to your Mix' })).toBeNull()
  })

  it('drops a lowered artist limit when the seed arrives from Mix', async () => {
    const user = userEvent.setup()
    const { streams } = stubRoutes()
    const { router } = renderWithProviders(<App />, { route: '/create/discover' })
    await user.type(await screen.findByRole('combobox'), 'sade')
    await user.click((await screen.findByRole('option', { name: 'Sade' })).firstElementChild!)
    fireEvent.change(screen.getByRole('slider', { name: 'Maximum number of artists' }), {
      target: { value: '8' },
    })
    fireEvent.change(screen.getByRole('slider', { name: 'How many songs' }), {
      target: { value: '4' },
    })
    expect(screen.getByText('Artist limit lowered to 4 to fit the song count.')).toBeVisible()

    await act(() => router.navigate('/create/mix'))
    await generateJazzMix(user, streams, mixPreview)
    await discoverFrom(user, 'So What', 'Discover from Miles Davis')
    await seedChip('Miles Davis')

    expect(screen.getByRole('slider', { name: 'Maximum number of artists' })).toHaveValue('10')
    expect(screen.queryByText(/Artist limit lowered/)).toBeNull()
  })

  it('does not prefill again on history navigation', async () => {
    const user = userEvent.setup()
    const { streams } = stubRoutes()
    const { router } = renderWithProviders(<App />, { route: '/create/mix' })
    await generateJazzMix(user, streams, mixPreview)
    await discoverFrom(user, 'So What', 'Discover from Miles Davis')
    await seedChip('Miles Davis')

    await act(() => router.navigate(-1))
    expect(await screen.findByText('Fuselist · not saved yet')).toBeVisible()
    await act(() => router.navigate(1))

    expect(await screen.findByRole('combobox')).toHaveValue('')
    expect(screen.queryByRole('group', { name: /Miles Davis/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Back to your Mix' })).toBeVisible()
  })

  it('keeps a result made from a reused recipe when the browser goes back to it', async () => {
    const user = userEvent.setup()
    const { streams, calls } = stubRoutes({
      'GET /api/playlists/playlist-1': () =>
        jsonResponse({
          id: 'playlist-1',
          name: 'Evening mix',
          kind: 'genre_mix',
          generation: mixGeneration,
          tracks: jazzTracks,
        }),
    })
    const { router } = renderWithProviders(<App />, {
      route: '/create/mix?reuse=playlist-1',
    })
    await user.click(await screen.findByRole('button', { name: 'Create Fuselist' }))
    await screen.findByText('Melofusing your songs')
    deliver(streams.at(-1)!, mixPreview)
    await screen.findByRole('button', { name: /More actions for So What/ })
    await discoverFrom(user, 'So What', 'Discover from Miles Davis')
    await seedChip('Miles Davis')

    await act(() => router.navigate(-1))

    expect(await screen.findByText('Fuselist · not saved yet')).toBeVisible()
    await screen.findByRole('button', { name: /More actions for So What/ })
    expect(requestsTo(calls, GENERATION)).toHaveLength(1)
  })

  it('lets a save finish while the listener moves to Discover', async () => {
    const user = userEvent.setup()
    let finishSave: (response: Response) => void = () => {}
    let saveSignal: AbortSignal | undefined
    const { streams } = stubRoutes({
      [`POST /api/previews/${PREVIEW_ID}/save`]: (_call, signal) => {
        saveSignal = signal
        return new Promise<Response>((resolve) => {
          finishSave = resolve
        })
      },
    })
    renderWithProviders(<App />, { route: '/create/mix' })
    await generateJazzMix(user, streams, mixPreview)
    await user.click(screen.getByRole('button', { name: 'Save to Spotify' }))

    await discoverFrom(user, 'So What', 'Discover from Miles Davis')

    await seedChip('Miles Davis')
    expect(screen.getByRole('button', { name: 'Create Fuselist' })).toBeDisabled()
    expect(saveSignal?.aborted).toBeFalsy()
    act(() => finishSave(jsonResponse(previewState(publishedDestination))))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Create Fuselist' })).toBeEnabled(),
    )
    expect(usePlaylistRunStore.getState().run?.status).toMatchObject({
      spotify: { save: { phase: 'settled' } },
    })

    await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Discover from a Discover result', () => {
  it('changes the seed in place and keeps the result until a confirmed generation', async () => {
    const user = userEvent.setup()
    const { calls, streams } = stubRoutes()
    const { router } = renderWithProviders(<App />, { route: '/create/discover' })
    await screen.findByRole('combobox')
    fireEvent.change(screen.getByRole('slider', { name: 'Maximum number of artists' }), {
      target: { value: '5' },
    })
    await generateSadeDiscover(user, streams, {
      ...jazzPreview(),
      playlist: discoverPreviewPlaylist,
    })
    const { run } = usePlaylistRunStore.getState()
    const before = calls.length

    await discoverFrom(user, 'So What', 'Discover from this song')

    const chip = await seedChip('So What')
    await waitFor(() => expect(chip).toHaveFocus())
    expect(screen.getByRole('radio', { name: 'Song' })).toBeChecked()
    expect(screen.queryByRole('slider', { name: 'Maximum number of artists' })).toBeNull()
    expect(screen.getByText(/Starting point changed to So What/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/create/discover')
    expect(router.state.location.search).toBe('')
    expect(usePlaylistRunStore.getState().run?.id).toBe(run?.id)
    expect(screen.getByText('Fuselist · not saved yet')).toBeVisible()
    expect(screen.queryByRole('link', { name: /Back to your/ })).toBeNull()
    expect(calls.slice(before)).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Fuse again' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('Replace your unsaved Fuselist?')
    await user.click(within(dialog).getByRole('button', { name: 'Keep Fuselist' }))

    expect(chip).toBeInTheDocument()
    expect(screen.getByText('Fuselist · not saved yet')).toBeVisible()
    expect(calls.slice(before)).toEqual([])

    await discoverFrom(user, 'So What', 'Discover from Miles Davis')
    expect(screen.getByRole('slider', { name: 'Maximum number of artists' })).toHaveValue('5')
  })
})

describe('Discover artist photo after changing the seed', () => {
  it('never shows the photo of the previous seed', async () => {
    const user = userEvent.setup()
    const lookups: ((response: Response) => void)[] = []
    const { streams } = stubRoutes({
      'POST /api/catalog/artwork': () =>
        new Promise<Response>((resolve) => {
          lookups.push(resolve)
        }),
    })
    renderWithProviders(<App />, { route: '/create/discover' })
    await generateSadeDiscover(user, streams, {
      ...jazzPreview(),
      playlist: discoverPreviewPlaylist,
    })

    await discoverFrom(user, 'So What', 'Discover from John Coltrane')
    await waitFor(() => expect(lookups).toHaveLength(1))
    await discoverFrom(user, 'So What', 'Discover from Miles Davis')
    await waitFor(() => expect(lookups).toHaveLength(2))
    const chip = await seedChip('Miles Davis')
    await act(async () => lookups[0](coltraneArtwork()))

    expect(chip.querySelector('li img')).toBeNull()

    const milesPhoto = 'https://i.scdn.co/image/miles'
    await act(async () =>
      lookups[1](jsonResponse({ artists: { 'artist-1': milesPhoto }, tracks: {} })),
    )
    await waitFor(() =>
      expect(chip.querySelector('li img')).toHaveAttribute('src', milesPhoto),
    )

    await discoverFrom(user, 'So What', 'Discover from John Coltrane')

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Remove John Coltrane' })).toBeVisible(),
    )
    expect((await seedChip('John Coltrane')).querySelector(`img[src="${milesPhoto}"]`)).toBeNull()
  })
})

describe('Discover from a result made with several artists', () => {
  it('replaces every chosen artist with the one from the result', async () => {
    const user = userEvent.setup()
    const { streams } = stubRoutes({
      'GET /api/artists/search': () =>
        jsonResponse({
          artists: [
            { id: 'artist-1', name: 'Sade', imageUrl: null },
            { id: 'artist-2', name: 'Maxwell', imageUrl: null },
          ],
        }),
    })
    renderWithProviders(<App />, { route: '/create/discover' })
    for (const name of ['Sade', 'Maxwell']) {
      await user.type(await screen.findByRole('combobox'), 'ar')
      await user.click((await screen.findByRole('option', { name })).firstElementChild!)
    }
    await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))
    await screen.findByText('Melofusing your songs')
    deliver(streams.at(-1)!, { ...jazzPreview(), playlist: discoverPreviewPlaylist })
    await screen.findByRole('button', { name: /More actions for So What/ })

    await discoverFrom(user, 'So What', 'Discover from Miles Davis')

    const chips = await seedChip('Miles Davis')
    await waitFor(() => expect(chips).toHaveFocus())
    expect(chips).toHaveAccessibleName('Selected artists: Miles Davis')
    expect(screen.queryByRole('button', { name: 'Remove Sade' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Remove Maxwell' })).toBeNull()
  })
})

describe('Discover from a Guest result', () => {
  beforeEach(() => {
    setAuthState(null)
  })

  const guestRoutes = {
    'GET /api/auth/me': () => jsonResponse({ terms: ACCEPTED_TERMS, user: null }),
  }

  it('moves to Discover without any prompt and asks only when generating', async () => {
    const user = userEvent.setup()
    const { calls, streams } = stubRoutes(guestRoutes)
    renderWithProviders(<App />, { route: '/create/mix' })
    await generateJazzMix(user, streams, mixPlaylist)

    await discoverFrom(user, 'So What', 'Discover from Miles Davis')

    await seedChip('Miles Davis')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(requestsTo(calls, ARTWORK)).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'Your Mix only lives in this browser tab.',
    )
    await user.click(screen.getByRole('button', { name: 'Keep Fuselist' }))

    expect(screen.getByRole('link', { name: 'Back to your Mix' })).toBeVisible()
    expect(requestsTo(calls, GENERATION)).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Create Fuselist' }))
    await user.click(await screen.findByRole('button', { name: 'Replace Fuselist' }))
    expect(requestsTo(calls, GENERATION)).toHaveLength(2)
  })
})

describe('Discover from a Create with AI result', () => {
  it('carries the intent settings and links back while the session exists', async () => {
    const user = userEvent.setup()
    const tracks = aiTracks(3)
    sessionStorage.setItem(
      'melofuse.aiSession',
      JSON.stringify({
        sessionId: AI_SESSION_ID,
        accessKey: AI_ACCESS_KEY,
        prompt: AI_PROMPT,
        playlistTitle: null,
      }),
    )
    const { calls } = stubRoutes({
      [`GET /api/ai/sessions/${AI_SESSION_ID}`]: () =>
        jsonResponse(generatedAiSessionState(aiGeneration({ tracks }), null)),
    })
    renderWithProviders(<App />, { route: '/create/ai' })
    await screen.findAllByRole('button', { name: /^More actions for/ })

    await discoverFrom(user, tracks[0].name, 'Discover from this song')

    await seedChip(tracks[0].name)
    expect(screen.getByRole('link', { name: 'Back to your Create with AI Fuselist' })).toHaveAttribute(
      'href',
      '/create/ai',
    )
    expect(screen.getByRole('radio', { name: 'Deep cuts' })).toBeChecked()
    expect(requestsTo(calls, GENERATION)).toEqual([])
  })

  it('leaves an earlier Discover result in place and opens its settings', async () => {
    const user = userEvent.setup()
    const tracks = aiTracks(3)
    sessionStorage.setItem(
      'melofuse.aiSession',
      JSON.stringify({
        sessionId: AI_SESSION_ID,
        accessKey: AI_ACCESS_KEY,
        prompt: AI_PROMPT,
        playlistTitle: null,
      }),
    )
    const { streams } = stubRoutes({
      [`GET /api/ai/sessions/${AI_SESSION_ID}`]: () =>
        jsonResponse(generatedAiSessionState(aiGeneration({ tracks }), null)),
    })
    const { router } = renderWithProviders(<App />, { route: '/create/discover' })
    await generateSadeDiscover(user, streams, {
      ...jazzPreview(),
      playlist: discoverPreviewPlaylist,
    })
    const runId = usePlaylistRunStore.getState().run?.id
    await act(() => router.navigate('/create/ai'))
    await screen.findByRole('button', {
      name: new RegExp(`^More actions for ${tracks[0].name} `),
    })

    await discoverFrom(user, tracks[0].name, 'Discover from this song')

    const chip = await seedChip(tracks[0].name)
    await waitFor(() => expect(chip).toHaveFocus())
    expect(screen.getByRole('button', { name: /Hide settings/ })).toBeVisible()
    expect(screen.getByText('Fuselist · not saved yet')).toBeVisible()
    expect(usePlaylistRunStore.getState().run?.id).toBe(runId)
  })

  it('offers no action while composing a refinement', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(
      'melofuse.aiSession',
      JSON.stringify({
        sessionId: AI_SESSION_ID,
        accessKey: AI_ACCESS_KEY,
        prompt: AI_PROMPT,
        playlistTitle: null,
      }),
    )
    stubRoutes({
      [`GET /api/ai/sessions/${AI_SESSION_ID}`]: () =>
        jsonResponse(generatedAiSessionState(aiGeneration({ tracks: aiTracks(3) }), null)),
    })
    renderWithProviders(<App />, { route: '/create/ai' })
    expect(await screen.findAllByRole('button', { name: /^More actions for/ })).toHaveLength(3)

    await user.click(screen.getByRole('button', { name: 'Fine-tune' }))

    expect(screen.queryByRole('button', { name: /^More actions for/ })).toBeNull()
  })
})

describe('Discover seed links', () => {
  it('lets a reused recipe win over a seed', async () => {
    stubRoutes({
      'GET /api/playlists/playlist-1': () =>
        jsonResponse({
          id: 'playlist-1',
          name: 'Evening discovery',
          kind: 'discover_artist',
          generation: discoverPlaylist.generation,
          tracks: jazzTracks,
        }),
    })
    const { router } = renderWithProviders(<App />, { route: '/create/discover' })
    await screen.findByRole('combobox')

    await act(() =>
      router.navigate('/create/discover?reuse=playlist-1&seed=artist:artist-9', {
        state: {
          seed: { kind: 'artist', artist: { id: 'artist-9', name: 'Nina', imageUrl: null } },
          origin: { kind: 'mix', runId: 1 },
          carry: { popularity: null, orderMode: null, filters: emptySelectionFilters() },
        },
      }),
    )

    expect(await seedChip('Sade')).toBeVisible()
    await waitFor(() => expect(router.state.location.search).toBe('?reuse=playlist-1'))
    expect(screen.queryByRole('group', { name: /Nina/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /Back to your/ })).toBeNull()
  })

  it.each([
    ['without state', '/create/discover?seed=artist:artist-1'],
    ['with an unknown kind', '/create/discover?seed=genre:jazz'],
  ])('leaves the form empty %s', async (_label, route) => {
    const { calls } = stubRoutes()
    const { router } = renderWithProviders(<App />, { route })

    expect(await screen.findByRole('combobox')).toHaveValue('')
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('link', { name: /Back to your/ })).toBeNull()
    expect(requestsTo(calls, PROVIDER_LOOKUP)).toEqual([])
    expect(requestsTo(calls, GENERATION)).toEqual([])
  })
})
