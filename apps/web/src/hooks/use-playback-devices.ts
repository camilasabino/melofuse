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

  function refresh() {
    void refetch({ cancelRefetch: false })
  }

  return {
    devices,
    resolution,
    device,
    prefer,
    refresh,
    isLoading: query.isPending,
    loadError: query.isLoadingError ? query.error : null,
    refreshError: query.isRefetchError ? query.error : null,
  }
}

export type PlaybackDevices = ReturnType<typeof usePlaybackDevices>
