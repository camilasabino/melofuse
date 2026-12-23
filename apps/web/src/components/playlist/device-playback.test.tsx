import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PlaybackDeviceDto, TrackDto } from '@melofuse/contracts'
import { api, ApiError } from '@/lib/api'
import { PlaylistPreview } from '@/components/playlist/playlist-preview'

function track(index: number, albumImageUrl?: string): TrackDto {
  return {
    id: `track-${index}`,
    name: `Song ${index}`,
    artistId: `artist-${index}`,
    artistName: `Artist ${index}`,
    durationMs: 180_000,
    popularity: 50,
    uri: `spotify:track:track-${index}`,
    albumImageUrl,
  }
}

const tracks = [track(1, 'https://images.example/one.jpg'), track(2)]

function device(
  id: string,
  name: string,
  overrides: Partial<PlaybackDeviceDto> = {},
): PlaybackDeviceDto {
  return { id, name, type: 'Computer', isActive: false, ...overrides }
}

const mac = device('mac', 'Mac', { isActive: true })
const phone = device('phone', 'Phone')

function apiError(status: number, code: string, details?: Record<string, unknown>) {
  return new ApiError('failed', status, {
    statusCode: status,
    code,
    message: 'failed',
    details,
  })
}

function mockDevices(...devices: PlaybackDeviceDto[]) {
  return vi.spyOn(api, 'listPlaybackDevices').mockResolvedValue({ devices })
}

function mockPlay() {
  return vi.spyOn(api, 'playOnSpotify').mockResolvedValue({ ok: true })
}

function renderPreview(props: { tracks?: TrackDto[] } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <PlaylistPreview tracks={props.tracks ?? tracks} />
    </QueryClientProvider>,
  )
}

async function openDeviceMode(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('tab', { name: 'Play on a device' }))
}

function row(name: RegExp) {
  return within(screen.getByRole('list')).getByRole('button', { name })
}

function returnToTab() {
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('device playback · what was sent', () => {
  it('names the device and marks only where the sequence starts', async () => {
    const play = mockPlay()
    mockDevices(mac, phone)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)

    await user.click(row(/Song 2/))

    expect(
      await screen.findByText('Sent to Mac. Control playback from Spotify.'),
    ).toBeVisible()
    expect(row(/Song 2/)).toHaveTextContent('Sent from here')
    expect(row(/Song 1/)).not.toHaveTextContent('Sent from here')
    expect(screen.queryByText(/playing/i)).not.toBeInTheDocument()
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('marks no row after playing everything and keeps the device that received it', async () => {
    const play = mockPlay()
    mockDevices(mac, phone)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)

    await user.click(screen.getByRole('button', { name: 'Play all' }))
    await screen.findByText(/^Sent to Mac\./)
    await user.selectOptions(screen.getByLabelText('Device'), 'phone')

    expect(screen.getByText(/^Sent to Mac\./)).toBeVisible()
    expect(screen.queryByText('Sent from here')).not.toBeInTheDocument()
    expect(play).toHaveBeenCalledTimes(1)
  })
})

describe('device playback · feedback placement', () => {
  afterEach(() => {
    Reflect.deleteProperty(window.HTMLElement.prototype, 'scrollIntoView')
  })

  function precedesList(element: HTMLElement) {
    return Boolean(
      element.compareDocumentPosition(screen.getByRole('list')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    )
  }

  it('announces the send above the songs, in a live region that was already there', async () => {
    mockPlay()
    mockDevices(mac)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)
    await screen.findByLabelText('Device')

    const region = screen.getByRole('status')
    expect(region).toBeEmptyDOMElement()

    await user.click(screen.getByRole('button', { name: 'Play all' }))

    await waitFor(() => expect(region).toHaveTextContent(/^Sent to Mac\./))
    expect(precedesList(region)).toBe(true)
  })

  it('brings a failure into view, but leaves the scroll alone on success', async () => {
    const scrollIntoView = vi.fn()
    Object.defineProperty(window.HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    })
    const play = mockPlay().mockRejectedValueOnce(apiError(403, 'PLAYBACK_RESTRICTED'))
    mockDevices(mac)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)

    await user.click(row(/Song 2/))

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(precedesList(retry)).toBe(true)
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' })

    await user.click(retry)

    await screen.findByText(/^Sent to Mac\./)
    expect(play).toHaveBeenCalledTimes(2)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })
})

describe('device playback · returning to the tab', () => {
  it('reads the devices once per return, only while the device view is open', async () => {
    const list = mockDevices(mac)
    const user = userEvent.setup()
    renderPreview()

    returnToTab()
    expect(list).not.toHaveBeenCalled()

    await openDeviceMode(user)
    await screen.findByLabelText('Device')
    expect(list).toHaveBeenCalledTimes(1)

    returnToTab()
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2))

    await user.click(screen.getByRole('tab', { name: 'Listen here' }))
    returnToTab()
    expect(list).toHaveBeenCalledTimes(2)
  })

  it('keeps the selector and says Spotify is busy when the new read is limited', async () => {
    const list = mockDevices(mac)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)
    await screen.findByLabelText('Device')
    list.mockRejectedValue(
      apiError(429, 'SPOTIFY_RATE_LIMITED', {
        retryAfterSeconds: 120,
        retryAfterSource: 'spotify',
      }),
    )

    returnToTab()

    expect(await screen.findByText(/asked to wait about 2 minutes/)).toBeVisible()
    expect(screen.getByLabelText('Device')).toHaveValue('mac')
    expect(screen.getByRole('button', { name: 'Play all' })).toBeEnabled()
  })

  it('selects the remembered device again once it is listed', async () => {
    const list = mockDevices(mac, phone)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)
    await user.selectOptions(await screen.findByLabelText('Device'), 'phone')

    list.mockResolvedValue({ devices: [mac] })
    returnToTab()
    await waitFor(() => expect(screen.getByLabelText('Device')).toHaveValue('mac'))

    list.mockResolvedValue({ devices: [mac, phone] })
    returnToTab()
    await waitFor(() => expect(screen.getByLabelText('Device')).toHaveValue('phone'))
  })
})

describe('device playback · restricted devices', () => {
  const tv = device('tv', 'TV', { isActive: true, isRestricted: true })

  it('offers a restricted device as unavailable, with the reason, and never picks it', async () => {
    const play = mockPlay()
    mockDevices(tv, phone)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)

    expect(await screen.findByLabelText('Device')).toHaveValue('phone')
    expect(
      screen.getByRole('option', { name: 'TV · Can’t be controlled from other apps' }),
    ).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Play all' }))

    await waitFor(() =>
      expect(play).toHaveBeenCalledWith(expect.objectContaining({ deviceId: 'phone' })),
    )
  })

  it('cannot play when every device is restricted', async () => {
    const play = mockPlay()
    mockDevices(tv)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)

    expect(
      await screen.findByText(/None of these devices can be controlled/),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Play all' })).toBeDisabled()
    expect(row(/Song 1/)).toBeDisabled()
    expect(screen.getByRole('link', { name: /Open in Spotify/i })).toBeVisible()
    expect(play).not.toHaveBeenCalled()
  })
})

describe('device playback · refusals', () => {
  async function playAllAndFail(error: ApiError) {
    const play = vi.spyOn(api, 'playOnSpotify').mockRejectedValue(error)
    mockDevices(mac)
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)
    await user.click(screen.getByRole('button', { name: 'Play all' }))
    return play
  }

  it('does not mention Premium when the device is restricted', async () => {
    await playAllAndFail(apiError(422, 'PLAYBACK_RESTRICTED'))

    expect(
      await screen.findByText(/didn’t allow playback on that device/),
    ).toBeVisible()
    expect(screen.queryByText(/Playing on a device requires/)).not.toBeInTheDocument()
  })

  it('says Premium is required when Spotify says so', async () => {
    await playAllAndFail(apiError(422, 'PREMIUM_REQUIRED'))

    expect(
      await screen.findByText('Playing on a device requires Spotify Premium.'),
    ).toBeVisible()
  })

  it.each([
    ['spotify', /asked to wait about 45 seconds/],
    ['melofuse', /Melofuse estimates about 45 seconds/],
  ])('says Spotify is busy with the %s wait', async (source, message) => {
    const play = await playAllAndFail(
      apiError(429, 'SPOTIFY_RATE_LIMITED', {
        retryAfterSeconds: 45,
        retryAfterSource: source,
      }),
    )

    expect(await screen.findByText(message)).toBeVisible()
    expect(screen.queryByText(/^Sent to/)).not.toBeInTheDocument()
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('says Spotify is busy when the first device read is limited', async () => {
    vi.spyOn(api, 'listPlaybackDevices').mockRejectedValue(
      apiError(429, 'SPOTIFY_QUOTA_EXCEEDED', {
        retryAfterSeconds: null,
        retryAfterSource: null,
      }),
    )
    const user = userEvent.setup()
    renderPreview()

    await openDeviceMode(user)

    expect(
      await screen.findByText(/temporarily limiting requests from Melofuse\. Try again later/),
    ).toBeVisible()
    expect(screen.queryByText(/No compatible Spotify devices/)).not.toBeInTheDocument()
  })
})

describe('device playback · tab memory', () => {
  it('opens the next result in the same mode and on the same device, without playing', async () => {
    const play = mockPlay()
    mockDevices(mac, phone)
    const user = userEvent.setup()
    const first = renderPreview()
    await openDeviceMode(user)
    await user.selectOptions(await screen.findByLabelText('Device'), 'phone')
    first.unmount()

    renderPreview({ tracks: [track(3), track(4)] })

    expect(screen.getByRole('tab', { name: 'Play on a device' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(await screen.findByLabelText('Device')).toHaveValue('phone')
    expect(play).not.toHaveBeenCalled()
  })

  it('remembers the device it sent to, and going back to Listen here', async () => {
    mockPlay()
    const list = mockDevices(mac, phone)
    const user = userEvent.setup()
    const first = renderPreview()
    await openDeviceMode(user)
    await user.click(screen.getByRole('button', { name: 'Play all' }))
    await screen.findByText(/^Sent to Mac\./)
    first.unmount()
    list.mockResolvedValue({
      devices: [
        { ...mac, isActive: false },
        { ...phone, isActive: true },
      ],
    })

    const second = renderPreview()
    expect(await screen.findByLabelText('Device')).toHaveValue('mac')
    await user.click(screen.getByRole('tab', { name: 'Listen here' }))
    second.unmount()
    renderPreview()

    expect(screen.getByRole('tab', { name: 'Listen here' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })
})

describe('device playback · covers', () => {
  it('shows each cover whole, with a neutral placeholder when there is none', async () => {
    mockDevices(mac, device('other', 'Other', { isActive: true }))
    const user = userEvent.setup()
    renderPreview()
    await openDeviceMode(user)
    await screen.findByText('Choose a device before playing.')

    const cover = row(/Song 1/).querySelector('img')!
    expect(cover).toHaveAttribute('src', 'https://images.example/one.jpg')
    expect(cover).toHaveAttribute('alt', '')
    expect(cover).toHaveClass('object-contain')
    expect(row(/Song 1/)).toBeDisabled()
    expect(cover.closest('[class*="opacity"]')).toBeNull()
    expect(row(/Song 2/).querySelector('[data-artwork-placeholder]')).not.toBeNull()

    fireEvent.error(cover)

    expect(row(/Song 1/).querySelector('img')).toBeNull()
    expect(row(/Song 1/).querySelector('[data-artwork-placeholder]')).not.toBeNull()
  })
})
