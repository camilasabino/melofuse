import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { onPageResume } from '@/lib/page-resume'
import {
  compatiblePlaybackDevices,
  resolvedDevice,
  resolvePlaybackDevice,
} from '@/lib/playback-devices'
import {
  readPlaybackPreference,
  rememberPlaybackPreference,
} from '@/lib/playback-preference'

type DeviceRefresh =
  | { phase: 'idle' }
  | { phase: 'pending'; loadError: unknown }
  | { phase: 'succeeded' }
  | { phase: 'failed' }

export function usePlaybackDevices(enabled: boolean) {
  const [preferredId, setPreferredId] = useState(
    () => readPlaybackPreference().deviceId,
  )
  const query = useQuery({
    queryKey: ['playback-devices'],
    queryFn: api.listPlaybackDevices,
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  })
  const { refetch } = query
  const [manualRefresh, setManualRefresh] = useState<DeviceRefresh>({
    phase: 'idle',
  })
  const isRefreshing = manualRefresh.phase === 'pending'

  // A confirmation holds only until the view closes or a later read fails.
  const hasOutcome =
    manualRefresh.phase === 'succeeded' || manualRefresh.phase === 'failed'
  const isOutdated =
    !enabled || (manualRefresh.phase === 'succeeded' && query.isError)
  if (hasOutcome && isOutdated) {
    setManualRefresh({ phase: 'idle' })
  }

  useEffect(() => {
    if (!enabled) {
      return
    }
    // One return fires several events: each joins the read already in flight.
    return onPageResume(() => {
      void refetch({ cancelRefetch: false })
    })
  }, [enabled, refetch])

  const devices = compatiblePlaybackDevices(query.data?.devices ?? [])
  const resolution = resolvePlaybackDevice(devices, preferredId)
  const device = resolvedDevice(resolution)

  function prefer(deviceId: string) {
    setPreferredId(deviceId)
    rememberPlaybackPreference({ deviceId })
  }

  const loadError = query.isLoadingError ? query.error : null

  async function readOnDemand() {
    setManualRefresh({ phase: 'pending', loadError })
    const result = await refetch({ cancelRefetch: false })
    setManualRefresh({ phase: result.isSuccess ? 'succeeded' : 'failed' })
  }

  function refresh() {
    if (!isRefreshing) {
      void readOnDemand()
    }
  }

  return {
    devices,
    resolution,
    device,
    prefer,
    refresh,
    isRefreshing,
    refreshPhase: manualRefresh.phase,
    // Retrying a failed first read puts the query back to pending with no error.
    isLoading: query.isPending && !isRefreshing,
    loadError:
      manualRefresh.phase === 'pending' ? manualRefresh.loadError : loadError,
    refreshError: query.isRefetchError ? query.error : null,
  }
}

export type PlaybackDevices = ReturnType<typeof usePlaybackDevices>
