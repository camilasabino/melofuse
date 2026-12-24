import {
  appSectionOf,
  destinationCurrent,
  isCreateHome,
  usesShellWidth,
  showsLibraryLinks,
  visibleDestinations,
  visibleSections,
} from '@/lib/app-navigation'

describe('appSectionOf', () => {
  it.each([
    ['/create', 'create'],
    ['/create/mix', 'create'],
    ['/create/discover', 'create'],
    ['/create/ai', 'create'],
    ['/library', 'library'],
    ['/stats', 'library'],
    ['/stats/', 'library'],
  ])('places %s in the %s section', (pathname, section) => {
    expect(appSectionOf(pathname)).toBe(section)
  })

  it.each(['/', '/terms', '/privacy', '/spotify-access', '/create/unknown'])(
    'leaves %s outside any section',
    (pathname) => {
      expect(appSectionOf(pathname)).toBeNull()
    },
  )
})

describe('visibleSections', () => {
  const allowed = {
    isResolved: true,
    canGenerate: true,
    canUseLibrary: false,
    termsAccepted: true,
  }

  it('offers only Create to a Guest who may create playlists', () => {
    expect(visibleSections(allowed)).toEqual(['create'])
  })

  it('adds Library for a Spotify session', () => {
    expect(visibleSections({ ...allowed, canUseLibrary: true })).toEqual([
      'create',
      'library',
    ])
  })

  it.each([
    ['the session is unresolved', { isResolved: false }],
    ['creation is restricted', { canGenerate: false, canUseLibrary: true }],
    ['the Terms are pending', { termsAccepted: false, canUseLibrary: true }],
  ])('offers no destinations while %s', (_reason, override) => {
    expect(visibleSections({ ...allowed, ...override })).toEqual([])
  })
})

describe('visibleDestinations', () => {
  it('lists the ways to create, then what was kept', () => {
    expect(visibleDestinations(['create', 'library']).map(({ to }) => to)).toEqual([
      '/create/mix',
      '/create/discover',
      '/create/ai',
      '/library',
      '/stats',
    ])
  })

  it('leaves out the sections the listener cannot reach', () => {
    expect(visibleDestinations(['create']).map(({ to }) => to)).not.toContain('/library')
    expect(visibleDestinations([])).toEqual([])
  })

  it('leaves Stats to the side rack, so four tabs fit on narrow screens', () => {
    const tabs = visibleDestinations(['create', 'library']).filter(({ rackOnly }) => !rackOnly)

    expect(tabs).toHaveLength(4)
    expect(tabs.map(({ to }) => to)).not.toContain('/stats')
  })
})

describe('destinationCurrent', () => {
  it.each([
    ['/library', '/library', 'page'],
    ['/library', '/library/', 'page'],
    ['/stats', '/stats', 'page'],
    ['/library', '/stats', 'true'],
    ['/stats', '/library', undefined],
    ['/create/mix', '/create', undefined],
  ])('marks %s on %s as %s', (to, pathname, expected) => {
    expect(destinationCurrent(to, pathname)).toBe(expected)
  })
})

describe('showsLibraryLinks', () => {
  it('shows the Library links on both of its views', () => {
    expect(showsLibraryLinks('/library', ['create', 'library'])).toBe(true)
    expect(showsLibraryLinks('/stats', ['create', 'library'])).toBe(true)
  })

  it('hides them everywhere else and from whoever cannot reach the Library', () => {
    expect(showsLibraryLinks('/stats', ['create'])).toBe(false)
    expect(showsLibraryLinks('/create/mix', ['create', 'library'])).toBe(false)
    expect(showsLibraryLinks('/terms', ['create', 'library'])).toBe(false)
  })
})

describe('isCreateHome', () => {
  it('matches only the Create home', () => {
    expect(isCreateHome('/create')).toBe(true)
    expect(isCreateHome('/create/mix')).toBe(false)
  })
})

describe('usesShellWidth', () => {
  it('gives the Create home, Mix, Discover, Create with AI, Library and Stats the full shell width', () => {
    expect(usesShellWidth('/create')).toBe(true)
    expect(usesShellWidth('/create/mix')).toBe(true)
    expect(usesShellWidth('/create/discover/')).toBe(true)
    expect(usesShellWidth('/create/ai')).toBe(true)
    expect(usesShellWidth('/library')).toBe(true)
    expect(usesShellWidth('/stats')).toBe(true)
    expect(usesShellWidth('/stats/')).toBe(true)
  })

  it('keeps reading pages on the reading width', () => {
    expect(usesShellWidth('/terms')).toBe(false)
    expect(usesShellWidth('/privacy')).toBe(false)
  })
})
