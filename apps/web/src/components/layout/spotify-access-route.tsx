import { Outlet } from 'react-router-dom'
import { RouteLoading } from '@/components/layout/route-loading'
import { SpotifyAccessRestricted } from '@/components/layout/spotify-access-restricted'
import { useCapabilities } from '@/hooks/use-capabilities'

export function SpotifyAccessRoute() {
  const { isResolved, canGenerate } = useCapabilities()

  if (!isResolved) {
    return <RouteLoading />
  }

  return canGenerate ? <Outlet /> : <SpotifyAccessRestricted />
}
