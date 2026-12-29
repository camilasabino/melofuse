import { act, fireEvent, render, screen } from '@testing-library/react'
import type { TrackDto } from '@melofuse/contracts'
import { InPagePlaylistPlayer } from '@/components/playlist/in-page-playlist-player'
import { STALLED_START_WAIT_MS } from '@/hooks/use-spotify-embed-controller'
import { useLocaleStore } from '@/i18n/use-locale'
import {
  READY_AFTER_LOAD_MS,
  RECOVERY_PAUSE_MS,
} from '@/lib/spotify-embed-connection'
import * as reload from '@/lib/runtime-recovery/reload-page'
import * as iframeApi from '@/lib/spotify-iframe-api'
import {
  FAKE_DURATION_MS,
  installFakeSpotifyEmbed,
} from '@/test/fake-spotify-embed'

const tracks: TrackDto[] = [
  {
    id: 'track1id0000000000001',
    name: 'First song',
    artistId: 'artist1',
    artistName: 'First artist',
    durationMs: 180_000,
    popularity: 50,
    uri: 'spotify:track:track1id0000000000001',
    externalUrl: 'https://open.spotify.com/track/track1id0000000000001',
  },
  {
    id: 'track2id0000000000002',
    name: 'Second song',
    artistId: 'artist2',
    artistName: 'Second artist',
    durationMs: 200_000,
    popularity: 40,
    uri: 'spotify:track:track2id0000000000002',
    externalUrl: 'https://open.spotify.com/track/track2id0000000000002',
  },
]

const [firstTrack, secondTrack] = tracks

function row(action: 'Play' | 'Pause', name: string) {
  return screen.getByRole('button', { name: new RegExp(`^${action}.*${name}`) })
}

async function renderPlayer(list: TrackDto[] = tracks) {
  const player = installFakeSpotifyEmbed()
  const view = render(<InPagePlaylistPlayer tracks={list} />)
  await act(async () => {})
  return { ...player, view }
}

function numbered(index: number): TrackDto {
  return {
    ...firstTrack,
    id: `listed-${index}`,
    name: `Listed song ${index}`,
    uri: `spotify:track:listed-${index}`,
  }
}

describe('InPagePlaylistPlayer iFrame API', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    iframeApi.resetSpotifyIFrameAPIForTests()
  })

  it('claims playback only once the embed reports it', async () => {
    const player = await renderPlayer()
    expect(screen.getByRole('button', { current: true })).toHaveTextContent('First song')
    expect(player.play).not.toHaveBeenCalled()

    fireEvent.click(row('Play', 'Second song'))

    expect(player.loadEntity).toHaveBeenCalledExactlyOnceWith(secondTrack.uri)
    expect(player.play).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /^Pause/ })).toBeNull()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    player.report(secondTrack.uri, { position: 700 })

    expect(row('Pause', 'Second song')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('Playing Second song')
  })

  it('pauses the playing song and resumes it where it was', async () => {
    const player = await renderPlayer()
    fireEvent.click(row('Play', 'Second song'))
    player.report(secondTrack.uri, { position: 700 })
    player.clearCommands()

    fireEvent.click(row('Pause', 'Second song'))
    expect(player.pause).toHaveBeenCalledTimes(1)
    player.report(secondTrack.uri, { isPaused: true, position: 4_000 })
    expect(screen.getByRole('status')).toHaveTextContent('Paused Second song')
    fireEvent.click(row('Play', 'Second song'))

    expect(player.resume).toHaveBeenCalledTimes(1)
    expect(player.play).not.toHaveBeenCalled()
    expect(player.loadEntity).not.toHaveBeenCalled()
  })

  it('plays the next song when one ends and stops after the last', async () => {
    const player = await renderPlayer()
    fireEvent.click(row('Play', 'First song'))
    player.report(firstTrack.uri, { position: 700 })
    player.clearCommands()

    player.report(firstTrack.uri, { position: FAKE_DURATION_MS })
    player.report(firstTrack.uri, { position: FAKE_DURATION_MS })

    expect(player.loadEntity).toHaveBeenCalledExactlyOnceWith(secondTrack.uri)
    expect(player.play).toHaveBeenCalledTimes(1)

    player.report(secondTrack.uri, { position: 700 })
    player.clearCommands()
    player.report(secondTrack.uri, { position: FAKE_DURATION_MS })

    expect(player.loadEntity).not.toHaveBeenCalled()
    expect(player.play).not.toHaveBeenCalled()
    expect(row('Play', 'Second song')).toHaveAttribute('aria-current', 'true')

    fireEvent.click(row('Play', 'Second song'))
    expect(player.play).toHaveBeenCalledTimes(1)
  })

  it('does not advance after a manual pause', async () => {
    const player = await renderPlayer()
    fireEvent.click(row('Play', 'First song'))
    player.report(firstTrack.uri, { position: 700 })
    player.clearCommands()

    player.report(firstTrack.uri, { isPaused: true, position: FAKE_DURATION_MS - 100 })

    expect(player.loadEntity).not.toHaveBeenCalled()
  })

  it('keeps the tapped song when the previous one ends at the same moment', async () => {
    const player = await renderPlayer([...tracks, numbered(3)])
    fireEvent.click(row('Play', 'First song'))
    player.report(firstTrack.uri, { position: 700 })
    fireEvent.click(row('Play', 'Listed song 3'))
    player.clearCommands()

    player.report(firstTrack.uri, { position: FAKE_DURATION_MS })

    expect(player.loadEntity).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { current: true })).toHaveTextContent('Listed song 3')
  })

  it('asks for one more tap when the browser blocks the start', async () => {
    const player = await renderPlayer()
    vi.useFakeTimers()
    fireEvent.click(row('Play', 'Second song'))
    player.report(secondTrack.uri, { isPaused: true })
    expect(screen.queryByText(/Tap the song again/)).toBeNull()

    act(() => {
      vi.advanceTimersByTime(STALLED_START_WAIT_MS)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Tap the song again')
    player.clearCommands()
    fireEvent.click(row('Play', 'Second song'))

    expect(player.play).toHaveBeenCalledTimes(1)
    expect(player.loadEntity).not.toHaveBeenCalled()
    player.report(secondTrack.uri, { position: 700 })
    expect(screen.queryByText(/Tap the song again/)).toBeNull()
  })

  it('expands the list when playback moves past the visible songs', async () => {
    const list = Array.from({ length: 12 }, (_, index) => numbered(index + 1))
    const player = await renderPlayer(list)
    fireEvent.click(row('Play', 'Listed song 10'))
    player.report(list[9].uri, { position: 700 })
    expect(screen.queryByRole('button', { name: /Listed song 11/ })).toBeNull()

    player.report(list[9].uri, { position: FAKE_DURATION_MS })
    player.report(list[10].uri, { position: 700 })

    expect(row('Pause', 'Listed song 11')).toBeVisible()
  })

  describe('with two sides', () => {
    const list = Array.from({ length: 24 }, (_, index) => numbered(index + 1))

    async function renderSides() {
      const player = installFakeSpotifyEmbed()
      const view = render(<InPagePlaylistPlayer tracks={list} sideB={list[12]} />)
      await act(async () => {})
      return { ...player, view }
    }

    const side = (name: 'Side A' | 'Side B') => screen.getByRole('radio', { name })

    it('numbers both sides as one list', async () => {
      await renderSides()

      expect(screen.getByRole('list', { name: 'Side A' }).children).toHaveLength(12)
      expect(screen.getByRole('list', { name: 'Side B' })).toHaveAttribute('start', '13')
      expect(row('Play', 'Listed song 13')).toHaveTextContent(/^Play\s*13/)
    })

    it('goes on from the last song of side A to the first of side B and turns the tape', async () => {
      const player = await renderSides()
      fireEvent.click(row('Play', 'Listed song 12'))
      player.report(list[11].uri, { position: 700 })
      expect(side('Side A')).toBeChecked()

      player.report(list[11].uri, { position: FAKE_DURATION_MS })

      expect(player.loadEntity).toHaveBeenLastCalledWith(list[12].uri)
      expect(side('Side B')).toBeChecked()
    })

    it('stays on the side being browsed when another one is playing', async () => {
      const player = await renderSides()
      fireEvent.click(row('Play', 'Listed song 1\\D'))
      player.report(list[0].uri, { position: 700 })
      fireEvent.click(side('Side B'))

      player.report(list[0].uri, { position: FAKE_DURATION_MS })

      expect(player.loadEntity).toHaveBeenLastCalledWith(list[1].uri)
      expect(side('Side B')).toBeChecked()
    })

    it('keeps the same player element when the side changes', async () => {
      const { view, destroy } = await renderSides()
      const host = view.container.querySelector('[data-spotify-embed-host]')

      fireEvent.click(side('Side B'))
      fireEvent.click(side('Side A'))

      expect(view.container.querySelector('[data-spotify-embed-host]')).toBe(host)
      expect(destroy).not.toHaveBeenCalled()
    })
  })

  it('exposes an explicit Open in Spotify link per track', async () => {
    installFakeSpotifyEmbed()
    render(<InPagePlaylistPlayer tracks={tracks} />)

    const openLinks = await screen.findAllByRole('link', {
      name: /Open .* in Spotify/i,
    })
    expect(openLinks[0]).toHaveAttribute(
      'href',
      'https://open.spotify.com/track/track1id0000000000001',
    )
    expect(openLinks[0]).toHaveAttribute('title', 'Open in Spotify')
    expect(openLinks[0]).not.toHaveTextContent('Open in Spotify')
  })

  it('keeps the latest rapid selection', async () => {
    const player = await renderPlayer()

    fireEvent.click(row('Play', 'First song'))
    fireEvent.click(row('Play', 'Second song'))

    expect(player.loadEntity).toHaveBeenLastCalledWith(secondTrack.uri)
    expect(screen.getByRole('button', { current: true })).toHaveTextContent('Second song')
  })

  it('replaces the loaded song without recreating the embed when it is removed', async () => {
    const player = await renderPlayer()
    fireEvent.click(row('Play', 'Second song'))
    player.clearCommands()

    player.view.rerender(<InPagePlaylistPlayer tracks={[firstTrack]} />)

    expect(screen.queryByRole('button', { name: /Second song/i })).toBeNull()
    expect(player.loadEntity).toHaveBeenLastCalledWith(firstTrack.uri)
    expect(player.destroy).not.toHaveBeenCalled()
    expect(iframeApi.loadSpotifyIFrameAPI).toHaveBeenCalledTimes(1)
  })

  it('destroys the controller on unmount', async () => {
    const player = await renderPlayer()

    player.view.unmount()

    expect(player.destroy).toHaveBeenCalled()
  })
})

describe('InPagePlaylistPlayer previous and next', () => {
  const list = [1, 2, 3].map(numbered)

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    iframeApi.resetSpotifyIFrameAPIForTests()
  })

  function step(name: 'Previous song' | 'Next song') {
    return screen.getByRole('button', { name })
  }

  it('plays the neighbor song and stops at both ends without looping', async () => {
    const player = await renderPlayer(list)
    expect(screen.getByText('1 of 3')).toBeVisible()
    expect(step('Previous song')).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(step('Previous song'))
    expect(player.loadEntity).not.toHaveBeenCalled()

    fireEvent.click(step('Next song'))
    fireEvent.click(step('Next song'))

    expect(player.loadEntity).toHaveBeenLastCalledWith(list[2].uri)
    expect(player.play).toHaveBeenCalledTimes(2)
    expect(screen.getByText('3 of 3')).toBeVisible()
    expect(step('Next song')).toHaveAttribute('aria-disabled', 'true')
    player.clearCommands()
    fireEvent.click(step('Next song'))
    expect(player.loadEntity).not.toHaveBeenCalled()

    fireEvent.click(step('Previous song'))
    expect(player.loadEntity).toHaveBeenCalledExactlyOnceWith(list[1].uri)
  })

  it('loads the song again instead of pausing when the neighbor is the same track', async () => {
    const player = await renderPlayer([list[0], { ...list[0] }])
    fireEvent.click(screen.getAllByRole('button', { name: /^Play.*Listed song 1/ })[0])
    player.report(list[0].uri, { position: 700 })
    player.clearCommands()

    fireEvent.click(step('Next song'))

    expect(player.loadEntity).toHaveBeenCalledExactlyOnceWith(list[0].uri)
    expect(player.pause).not.toHaveBeenCalled()
  })

  it('leaves the next song ready for one tap when its start is blocked', async () => {
    const player = await renderPlayer(list)
    vi.useFakeTimers()
    fireEvent.click(step('Next song'))
    player.report(list[1].uri, { isPaused: true })
    act(() => {
      vi.advanceTimersByTime(STALLED_START_WAIT_MS)
    })

    expect(screen.getByRole('status')).toHaveTextContent('Tap the song again')
    expect(screen.queryByText('2 of 3')).toBeNull()
    player.clearCommands()
    fireEvent.click(row('Play', 'Listed song 2'))

    expect(player.play).toHaveBeenCalledTimes(1)
    expect(player.loadEntity).not.toHaveBeenCalled()
  })

  it.each([
    ['narrow', true, '80px'],
    ['wide', false, '152px'],
  ])('sizes the embed once for a %s screen', async (_, matches, height) => {
    const matchMedia = vi.fn().mockReturnValue({ matches })
    vi.stubGlobal('matchMedia', matchMedia)
    const player = await renderPlayer(list)
    const host = player.view.container.querySelector('[data-spotify-embed-host]')
    expect(host).toHaveStyle({ minHeight: height })

    matchMedia.mockReturnValue({ matches: !matches })
    fireEvent.click(step('Next song'))

    expect(host).toHaveStyle({ minHeight: height })
    expect(player.destroy).not.toHaveBeenCalled()
  })
})

describe('InPagePlaylistPlayer while the Spotify frame is not ready', () => {
  const list = [1, 2, 3].map(numbered)

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    sessionStorage.clear()
    iframeApi.resetSpotifyIFrameAPIForTests()
  })

  async function renderCovered(options?: Parameters<typeof installFakeSpotifyEmbed>[0]) {
    const player = installFakeSpotifyEmbed(options)
    const view = render(<InPagePlaylistPlayer tracks={list} />)
    await act(async () => {})
    return {
      ...player,
      view,
      cover: () => view.container.querySelector('[data-embed-cover]'),
      host: () => view.container.querySelector<HTMLElement>('[data-spotify-embed-host]')!,
    }
  }

  it('covers the first load until the embed says it is ready', async () => {
    const player = await renderCovered({ answers: false })

    expect(player.cover()).toHaveAttribute('data-embed-cover', 'loading')
    expect(player.host()).toHaveAttribute('inert')
    player.loadFrame()
    expect(player.cover()).not.toBeNull()

    player.sayReady()
    expect(player.cover()).toBeNull()
    expect(player.host()).not.toHaveAttribute('inert')
  })

  it('covers the frame before asking it for another song', async () => {
    const player = await renderCovered()
    expect(player.cover()).toBeNull()
    player.setAnswering(false)

    for (const name of ['Next song', 'Previous song']) {
      fireEvent.click(screen.getByRole('button', { name }))
      expect(player.cover()).toHaveAttribute('data-embed-cover', 'loading')
      player.loadFrame()
      expect(player.cover()).not.toBeNull()
      player.sayReady()
      expect(player.cover()).toBeNull()
    }
    expect(player.loadEntity).toHaveBeenCalledTimes(2)
  })

  it('moves a focus held in the frame to the player when the next song loads on its own', async () => {
    const player = await renderCovered()
    fireEvent.click(row('Play', 'Listed song 1'))
    const frame = player.host().firstElementChild as HTMLElement
    frame.tabIndex = -1
    player.report(list[0].uri, { position: 700 })
    frame.focus()

    player.report(list[0].uri, { position: FAKE_DURATION_MS })

    expect(screen.getByRole('group', { name: 'Spotify player' })).toHaveFocus()
  })

  it('offers a page reload that keeps the selected song when the loader cannot run again', async () => {
    const reloadPage = vi.spyOn(reload, 'reloadPage').mockImplementation(() => {})
    installFakeSpotifyEmbed()
    vi.spyOn(iframeApi, 'loadSpotifyIFrameAPI').mockRejectedValue(new Error('cdn'))
    vi.spyOn(iframeApi, 'isSpotifyIFrameAPIStuck').mockReturnValue(true)
    const view = render(<InPagePlaylistPlayer tracks={list} />)
    await act(async () => {})

    expect(view.container.querySelector('[data-embed-cover]')).toHaveAttribute(
      'data-embed-cover',
      'needs-reload',
    )
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(screen.getByRole('link', { name: /^Open in Spotify/ })).toHaveAttribute(
      'href',
      list[0].externalUrl,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Next song' }))
    await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'Reload page' }))
    view.unmount()

    expect(reloadPage).toHaveBeenCalledTimes(1)
    await renderCovered()
    expect(screen.getByText('2 of 3')).toBeVisible()
    expect(sessionStorage).toHaveLength(0)
  })
})

describe('InPagePlaylistPlayer when the Spotify player does not load', () => {
  const list = [1, 2, 3].map(numbered)

  afterEach(() => {
    act(() => useLocaleStore.getState().setLocale('en'))
    vi.useRealTimers()
    vi.restoreAllMocks()
    iframeApi.resetSpotifyIFrameAPIForTests()
  })

  async function renderFailedPlayer() {
    const player = await renderPlayer(list)
    vi.useFakeTimers()
    const settle = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))
    player.setAnswering(false)
    fireEvent.click(screen.getByRole('button', { name: 'Next song' }))
    player.clearCommands()
    for (let attempt = 0; attempt < 2; attempt += 1) {
      player.loadFrame()
      await settle(READY_AFTER_LOAD_MS)
      await settle(RECOVERY_PAUSE_MS)
    }
    const cover = () => player.view.container.querySelector('[data-embed-cover]')
    const host = () => player.view.container.querySelector('[data-spotify-embed-host]')
    return { player, settle, cover, host }
  }

  it('replaces the frame with ways out and keeps the song and its place', async () => {
    const { cover, host } = await renderFailedPlayer()

    expect(cover()).toHaveAttribute('data-embed-cover', 'failed')
    expect(host()).toBeEmptyDOMElement()
    expect(host()).toHaveAttribute('inert')
    expect(screen.getByRole('status')).toHaveTextContent('The Spotify player didn’t load.')
    expect(screen.queryByText(/Tap the song again/)).toBeNull()
    expect(screen.getByRole('link', { name: /^Open in Spotify/ })).toHaveAttribute(
      'href',
      list[1].externalUrl,
    )
    expect(screen.getByRole('button', { current: true })).toHaveTextContent('Listed song 2')
    expect(screen.getByText('2 of 3')).toBeVisible()
  })

  it('plays the same song after a retry and keeps the focus in the player', async () => {
    const { player, settle, cover } = await renderFailedPlayer()
    player.setAnswering(true)
    player.clearCommands()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByRole('group', { name: 'Spotify player' })).toHaveFocus()
    await settle()

    expect(cover()).toBeNull()
    expect(player.createController.mock.lastCall?.[1].uri).toBe(list[1].uri)
    expect(player.play).toHaveBeenCalledTimes(1)
    player.report(list[1].uri, { position: 700 })
    expect(row('Pause', 'Listed song 2')).toBeVisible()
  })

  it('still moves to the next song', async () => {
    const { player, settle, cover } = await renderFailedPlayer()
    player.setAnswering(true)

    fireEvent.click(screen.getByRole('button', { name: 'Next song' }))
    await settle()

    expect(cover()).toBeNull()
    expect(player.createController.mock.lastCall?.[1].uri).toBe(list[2].uri)
    expect(screen.getByText('3 of 3')).toBeVisible()
  })

  it.each([
    ['es', 'No se cargó el reproductor de Spotify.', 'Reintentar', 'Abrir en Spotify'],
    ['pt', 'O player do Spotify não carregou.', 'Tentar de novo', 'Abrir no Spotify'],
  ] as const)('explains the failure in %s', async (locale, message, retry, open) => {
    const { cover } = await renderFailedPlayer()
    act(() => useLocaleStore.getState().setLocale(locale))

    expect(cover()).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: retry })).toBeVisible()
    expect(screen.getByRole('link', { name: new RegExp(`^${open}`) })).toBeVisible()
  })
})

describe('InPagePlaylistPlayer when songs are removed', () => {
  const third: TrackDto = {
    ...tracks[1],
    id: 'track3id0000000000003',
    name: 'Third song',
    uri: 'spotify:track:track3id0000000000003',
  }
  const all = [...tracks, third]
  const [first, second] = all

  afterEach(() => {
    vi.restoreAllMocks()
    iframeApi.resetSpotifyIFrameAPIForTests()
  })

  async function renderWithSelection(track: TrackDto, state: 'playing' | 'paused') {
    const player = await renderPlayer(all)

    fireEvent.click(row('Play', track.name))
    player.report(track.uri, { position: 700 })
    if (state === 'paused') {
      player.report(track.uri, { isPaused: true, position: 900 })
    }
    player.clearCommands()

    return {
      ...player,
      keep: (kept: TrackDto[]) => {
        player.view.rerender(<InPagePlaylistPlayer tracks={kept} />)
      },
    }
  }

  function expectSelected(track: TrackDto) {
    expect(screen.getByRole('button', { current: true })).toHaveTextContent(track.name)
  }

  it('continues with the next kept song when the playing song is removed', async () => {
    const player = await renderWithSelection(second, 'playing')

    player.keep([first, third])

    expect(player.loadEntity).toHaveBeenCalledExactlyOnceWith(third.uri)
    expect(player.play).toHaveBeenCalledTimes(1)
    expectSelected(third)
  })

  it('stops and selects a kept song when the playing song has no next one', async () => {
    const player = await renderWithSelection(third, 'playing')

    player.keep([first, second])

    expect(player.pause).toHaveBeenCalled()
    expect(player.loadEntity).toHaveBeenCalledExactlyOnceWith(second.uri)
    expect(player.play).not.toHaveBeenCalled()
    expectSelected(second)
  })

  it('does not start playback when the removed song was paused', async () => {
    const player = await renderWithSelection(second, 'paused')

    player.keep([first, third])

    expect(player.loadEntity).toHaveBeenCalledExactlyOnceWith(third.uri)
    expect(player.play).not.toHaveBeenCalled()
    expectSelected(third)
  })

  it('does not interrupt playback when another song is removed', async () => {
    const player = await renderWithSelection(second, 'playing')

    player.keep([second, third])

    expect(player.loadEntity).not.toHaveBeenCalled()
    expect(player.play).not.toHaveBeenCalled()
    expect(player.pause).not.toHaveBeenCalled()
    expectSelected(second)
  })

  it('does not start the restored song when a removal is undone', async () => {
    const player = await renderWithSelection(second, 'playing')
    player.keep([first, third])
    player.loadEntity.mockClear()
    player.play.mockClear()

    player.keep(all)

    expect(player.loadEntity).not.toHaveBeenCalled()
    expect(player.play).not.toHaveBeenCalled()
    expectSelected(third)
  })
})

describe('InPagePlaylistPlayer published playlist embed', () => {
  afterEach(() => {
    useLocaleStore.getState().setLocale('en')
  })

  it.each([
    ['en', 'Listen to your playlist'],
    ['es', 'Escucha tu playlist'],
    ['pt', 'Ouça sua playlist'],
  ] as const)('names the iframe as a playlist in %s', (locale, title) => {
    useLocaleStore.getState().setLocale(locale)
    render(<InPagePlaylistPlayer tracks={[]} spotifyId="playlist-1" />)

    const frame = screen.getByTitle(title)
    expect(frame.tagName).toBe('IFRAME')
    expect(frame).toHaveAttribute(
      'src',
      expect.stringContaining('playlist-1'),
    )
    expect(frame.getAttribute('title')).not.toMatch(/Fuselist/i)
  })
})
