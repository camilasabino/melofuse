import { renderHook, act, waitFor } from '@testing-library/react'
import { api } from '@/lib/api'
import {
  readPlaybackPreference,
  rememberPlaybackPreference,
} from '@/lib/playback-preference'
import { useAuthStore } from '@/stores/auth-store'
import { useAuth, useAuthBootstrap } from './use-auth'

const forgotten = { mode: null, deviceId: null }

describe('playback preference and the session', () => {
  beforeEach(() => {
    rememberPlaybackPreference({ mode: 'device', deviceId: 'phone' })
    vi.spyOn(api, 'getMe').mockResolvedValue({
      user: null,
      spotifyAccess: null,
      terms: null,
    } as unknown as Awaited<ReturnType<typeof api.getMe>>)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    useAuthStore.setState(useAuthStore.getInitialState())
  })

  it.each([
    ['logout', 'logout'],
    ['deleteAccount', 'deleteAccount'],
  ] as const)('is forgotten on %s', async (action, request) => {
    vi.spyOn(api, request).mockResolvedValue(undefined as never)
    const { result } = renderHook(() => useAuth())

    await act(() => result.current[action]())

    expect(readPlaybackPreference()).toEqual(forgotten)
  })

  it('is forgotten when the session ends in another tab', async () => {
    useAuthStore.setState({ isInitialized: true })
    renderHook(() => useAuthBootstrap())
    const otherTab = new BroadcastChannel('melofuse.sessionEnd')

    otherTab.postMessage(null)

    await waitFor(() => expect(readPlaybackPreference()).toEqual(forgotten))
    otherTab.close()
  })
})
