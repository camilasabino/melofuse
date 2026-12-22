import { useEffect, useRef } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  DISCOVER_SEED_PARAM,
  parseDiscoverSeedArrival,
  readDiscoverSeedOrigin,
  type DiscoverSeedArrival,
  type DiscoverSeedOrigin,
} from '@/components/playlist/discover-seed-handoff'

export function useDiscoverSeedArrival(
  onArrival: (arrival: DiscoverSeedArrival) => void,
): DiscoverSeedOrigin | null {
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const param = params.get(DISCOVER_SEED_PARAM)
  const isReusing = params.has('reuse')
  const isPending = param !== null
  const consumeRef = useRef<() => void>(() => {})

  consumeRef.current = () => {
    const arrival = isReusing ? null : parseDiscoverSeedArrival(param, location.state)
    if (arrival) {
      onArrival(arrival)
    }
    const next = new URLSearchParams(params)
    next.delete(DISCOVER_SEED_PARAM)
    void navigate(
      { pathname: location.pathname, search: next.toString() },
      { replace: true, state: arrival ? { origin: arrival.origin } : null },
    )
  }

  useEffect(() => {
    if (isPending) {
      consumeRef.current()
    }
  }, [isPending])

  return isReusing ? null : readDiscoverSeedOrigin(location.state)
}
