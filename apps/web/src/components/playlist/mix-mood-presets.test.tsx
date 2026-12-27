import { act, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { AI_MOODS, type AiMood } from '@melofuse/contracts'
import { MOOD_LABEL_KEYS } from '@/components/ai/ai-copy'
import { MixPlaylistForm } from '@/components/playlist/mix-playlist-form'
import { messages } from '@/i18n/all-messages'
import { useLocaleStore } from '@/i18n/use-locale'
import {
  jsonResponse,
  ndjsonResponse,
  renderWithProviders,
  setAuthState,
  stubApi,
} from '@/test/app-harness'
import { guestJazzPlaylist } from '@/test/playlist-fixtures'

vi.mock('@/lib/playlist-cover', () => ({
  renderPlaylistCoverBase64: vi.fn().mockResolvedValue('cover-data'),
}))

function genre(mood: AiMood, position: number) {
  return { id: `${mood}-${position}`, name: `${mood} genre ${position}` }
}

const presets = AI_MOODS.map((mood) => ({
  mood,
  genres: [genre(mood, 1), genre(mood, 2)],
}))

function setup(
  moods: () => Response = () => jsonResponse({ presets }),
) {
  setAuthState(null)
  const api = stubApi({
    'GET /api/genres': () =>
      jsonResponse({ genres: [{ id: 'jazz', name: 'Jazz' }] }),
    'GET /api/genres/moods': moods,
    'GET /api/genres/explore': () =>
      jsonResponse({ genres: [], hasMore: false }),
    'POST /api/generate/mix': () =>
      ndjsonResponse({ type: 'result', playlist: guestJazzPlaylist }),
  })
  renderWithProviders(<MixPlaylistForm />)
  return { ...api, user: userEvent.setup() }
}

async function openGenres(user: UserEvent) {
  await user.click(screen.getByRole('radio', { name: 'Genres' }))
  return screen.findByRole('button', { name: 'Choose by mood' })
}

async function chooseMood(user: UserEvent, name: string) {
  await user.click(screen.getByRole('button', { name: 'Choose by mood' }))
  await user.click(screen.getByRole('option', { name }))
}

function selectedGenres() {
  return screen
    .queryAllByRole('button', { name: /^Remove / })
    .map((button) => button.getAttribute('aria-label')!.replace('Remove ', ''))
}

afterEach(() => {
  useLocaleStore.getState().setLocale('en')
  vi.unstubAllGlobals()
})

describe('MixPlaylistForm mood presets', () => {
  it.each(presets)('preselects the genres of $mood', async ({ mood, genres }) => {
    const { user } = setup()
    const trigger = await openGenres(user)

    await chooseMood(user, messages.en[MOOD_LABEL_KEYS[mood]])

    expect(selectedGenres()).toHaveLength(genres.length)
    expect(trigger).toHaveTextContent(
      messages.en[MOOD_LABEL_KEYS[mood]],
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps preset genres editable and sends only the genres that remain', async () => {
    const { user, calls } = setup()
    const trigger = await openGenres(user)
    await chooseMood(user, 'Happy')

    await user.click(screen.getAllByRole('button', { name: /^Remove / })[0])
    await user.click(screen.getByRole('button', { name: 'Jazz' }))

    expect(trigger).toHaveTextContent('Choose by mood')
    await user.click(screen.getByRole('button', { name: 'Create playlist' }))
    const request = await vi.waitFor(() => {
      const call = calls.find((item) => item.url === '/api/generate/mix')
      expect(call).toBeDefined()
      return call!
    })
    expect(request.body).toMatchObject({
      kind: 'genre_mix',
      genreIds: ['happy-2', 'jazz'],
    })
    expect(request.body).not.toHaveProperty('mood')
  })

  it('asks before replacing a selection and keeps it when declined', async () => {
    const { user } = setup()
    await openGenres(user)
    await user.click(screen.getByRole('button', { name: 'Jazz' }))

    await chooseMood(user, 'Calm')
    const dialog = screen.getByRole('dialog', { name: 'Replace your genres?' })
    expect(dialog).toHaveTextContent('calm genre 1, calm genre 2')
    await user.click(
      within(dialog).getByRole('button', { name: 'Keep mine' }),
    )

    expect(selectedGenres()).toEqual(['Jazz'])

    await chooseMood(user, 'Calm')
    await user.click(screen.getByRole('button', { name: 'Replace' }))

    expect(selectedGenres()).toHaveLength(2)
    expect(selectedGenres()).not.toContain('Jazz')
  })

  it('switches directly between presets while the genres are untouched', async () => {
    const { user } = setup()
    await openGenres(user)

    await chooseMood(user, 'Happy')
    await chooseMood(user, 'Calm')
    await user.click(screen.getByRole('radio', { name: 'Artists' }))
    await user.click(screen.getByRole('radio', { name: 'Genres' }))
    await chooseMood(user, 'Sad')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(selectedGenres()).toEqual(['sad genre 1', 'sad genre 2'])
  })

  it.each([
    ['removing a genre', [/^Remove /]],
    ['adding a genre', ['Jazz']],
    ['removing and adding back a genre', ['Jazz', 'Remove Jazz']],
  ] as const)('asks before replacing a preset after %s', async (_, clicks) => {
    const { user } = setup()
    await openGenres(user)
    await chooseMood(user, 'Happy')
    for (const name of clicks) {
      await user.click(screen.getAllByRole('button', { name })[0])
    }

    await chooseMood(user, 'Calm')

    expect(
      screen.getByRole('dialog', { name: 'Replace your genres?' }),
    ).toBeInTheDocument()
  })

  it('hides the selector and keeps genre mixes working without the moods endpoint', async () => {
    const { user, calls } = setup(() =>
      jsonResponse({ message: 'Not Found' }, 404),
    )
    await user.click(screen.getByRole('radio', { name: 'Genres' }))
    await vi.waitFor(() =>
      expect(calls.some((call) => call.url === '/api/genres/moods')).toBe(true),
    )

    await user.click(await screen.findByRole('button', { name: 'Jazz' }))
    await user.click(screen.getByRole('button', { name: 'Create playlist' }))

    await vi.waitFor(() =>
      expect(calls.some((call) => call.url === '/api/generate/mix')).toBe(true),
    )
    expect(
      screen.queryByRole('button', { name: 'Choose by mood' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['es', 'Elegir por estado de ánimo', 'Alegre'],
    ['pt', 'Escolher por clima', 'Alegre'],
  ] as const)('translates the selector into %s', async (locale, label, mood) => {
    const { user } = setup()
    act(() => useLocaleStore.getState().setLocale(locale))
    await user.click(screen.getByRole('radio', { name: /^G[eéê]neros$/ }))
    const trigger = await screen.findByRole('button', { name: label })
    expect(trigger).toHaveTextContent(label)
    expect(screen.getByText(label, { selector: 'label' })).toHaveClass('sr-only')

    await user.click(trigger)

    expect(screen.getAllByRole('option')).toHaveLength(AI_MOODS.length)
    expect(screen.getByRole('option', { name: mood })).toBeInTheDocument()
  })
})
