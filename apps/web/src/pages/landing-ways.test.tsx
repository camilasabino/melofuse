import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/App'
import { useLocaleStore } from '@/i18n/use-locale'
import {
  ACCEPTED_TERMS,
  jsonResponse,
  renderWithProviders,
  setAuthState,
  stubApi,
} from '@/test/app-harness'

function stubSession(spotifyAccess: boolean) {
  setAuthState(null, false)
  stubApi({
    'GET /api/auth/me': () =>
      jsonResponse({ terms: ACCEPTED_TERMS, user: null, spotifyAccess }),
  })
}

async function openLanding() {
  renderWithProviders(<App />, { route: '/' })
  await screen.findAllByRole('button', { name: 'Connect Spotify' })
  return screen.getByRole('region', { name: 'Three ways to start' })
}

const panel = (section: HTMLElement, name: string) =>
  within(section).getByRole('tabpanel', { name })

const tab = (section: HTMLElement, name: string) =>
  within(section).getByRole('tab', { name: new RegExp(`^${name}`) })

const isOpen = (section: HTMLElement, name: string) =>
  panel(section, name).hasAttribute('data-open')

beforeEach(() => stubSession(true))

afterEach(() => {
  act(() => useLocaleStore.getState().setLocale('en'))
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Ways to start on the landing page', () => {
  it.each([
    [
      'en',
      'Three ways to start',
      ['Mix', 'Discover', 'Create with AI'],
      /Up to \d+ artists or \d+ genres|One artist or one song/,
    ],
    [
      'es',
      'Tres formas de empezar',
      ['Mezclar', 'Descubrir', 'Crear con IA'],
      /Hasta \d+ artistas o \d+ géneros|^Un artista o una canción$/,
    ],
    [
      'pt',
      'Três formas de começar',
      ['Misturar', 'Descobrir', 'Criar com IA'],
      /Até \d+ artistas ou \d+ gêneros|^Um artista ou uma música$/,
    ],
  ] as const)('shows each method without its limits in %s', async (locale, title, labels, limits) => {
    renderWithProviders(<App />, { route: '/' })
    act(() => useLocaleStore.setState({ locale }))

    const section = await screen.findByRole('region', { name: title })

    labels.forEach((name) => {
      expect(tab(section, name)).toBeVisible()
      expect(within(section).getByRole('tabpanel', { name })).toBeInTheDocument()
    })
    expect(within(section).getAllByRole('tab')).toHaveLength(labels.length)
    expect(within(section).queryByText(limits)).not.toBeInTheDocument()
  })

  it('opens Mix first and only one demonstration at a time', async () => {
    const section = await openLanding()

    expect(within(section).getByRole('tab', { selected: true })).toBe(tab(section, 'Mix'))
    expect(isOpen(section, 'Mix')).toBe(true)
    expect(isOpen(section, 'Discover')).toBe(false)

    await userEvent.click(tab(section, 'Discover'))

    expect(within(section).getByRole('tab', { selected: true })).toBe(tab(section, 'Discover'))
    expect(isOpen(section, 'Mix')).toBe(false)
    expect(isOpen(section, 'Discover')).toBe(true)
  })

  it('moves between the ways with the keyboard and keeps one tab stop', async () => {
    const user = userEvent.setup()
    const section = await openLanding()
    act(() => tab(section, 'Mix').focus())

    for (const [key, name] of [
      ['{ArrowRight}', 'Discover'],
      ['{End}', 'Create with AI'],
      ['{ArrowRight}', 'Mix'],
      ['{ArrowLeft}', 'Create with AI'],
      ['{Home}', 'Mix'],
    ] as const) {
      await user.keyboard(key)
      const current = tab(section, name)
      expect(current).toHaveFocus()
      expect(current).toHaveAttribute('aria-selected', 'true')
      expect(isOpen(section, name)).toBe(true)
      expect(
        within(section)
          .getAllByRole('tab')
          .filter((candidate) => candidate.tabIndex === 0),
      ).toEqual([current])
    }
  })

  it('goes from the Discover starting songs straight to the songs it finds', async () => {
    const section = await openLanding()
    const discover = within(panel(section, 'Discover'))
    const [picks, songs] = discover.getAllByRole('list')

    expect(discover.getByText('Starting songs')).toBeInTheDocument()
    expect(discover.getAllByRole('list')).toHaveLength(2)
    expect(within(picks!).getAllByRole('listitem')).toHaveLength(2)
    expect(within(songs!).getAllByRole('listitem')[0]).toHaveTextContent('AlisonSlowdive')
  })

  it('lists the Create with AI criteria in the order of the real summary', async () => {
    const section = await openLanding()
    const ai = within(panel(section, 'Create with AI'))

    expect(ai.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Based on',
      'Versions',
      'Songs',
      'Familiarity',
    ])
  })

  it('leads each demonstration to its own way', async () => {
    const section = await openLanding()

    for (const [name, link, to] of [
      ['Mix', 'Go to Mix', '/create/mix'],
      ['Discover', 'Go to Discover', '/create/discover'],
      ['Create with AI', 'Go to Create with AI', '/create/ai'],
    ] as const) {
      expect(within(panel(section, name)).getByRole('link', { name: link })).toHaveAttribute(
        'href',
        to,
      )
    }
  })

  it('leads to the explanation while creating requires an authorized account', async () => {
    stubSession(false)
    const section = await openLanding()

    for (const link of within(section).getAllByRole('link')) {
      expect(link).toHaveAttribute('href', '/create')
    }
  })
})
