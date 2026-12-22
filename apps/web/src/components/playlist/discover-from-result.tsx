import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DISCOVER_PATH } from '@/lib/app-routes'
import { usePlaylistRunStore } from '@/stores/playlist-run-store'
import {
  DiscoverFromResultContext,
  type DiscoverFromResult,
} from './discover-from-result-context'
import type { DiscoverResultSource } from './discover-result-source'
import {
  artistResultSeed,
  discoverSeedSearch,
  trackResultSeed,
  type DiscoverResultSeed,
} from './discover-seed-handoff'

export function DiscoverFromResultProvider({
  source,
  onSamePage,
  children,
}: Readonly<{
  source: DiscoverResultSource | null
  onSamePage?: (seed: DiscoverResultSeed) => void
  children: ReactNode
}>) {
  const navigate = useNavigate()
  const { search } = useLocation()

  function selection(from: DiscoverResultSource): DiscoverFromResult {
    function select(seed: DiscoverResultSeed) {
      const { origin, carry } = from
      if (origin.kind === 'discover') {
        onSamePage?.(seed)
        return
      }
      if (origin.kind === 'mix') {
        usePlaylistRunStore.getState().keepForReturn({ runId: origin.runId, search })
      }
      void navigate(
        { pathname: DISCOVER_PATH, search: discoverSeedSearch(seed) },
        { state: { seed, origin, carry } },
      )
    }

    return {
      selectTrack: (track) => select(trackResultSeed(track)),
      selectArtist: (artist) => select(artistResultSeed(artist, from.artists)),
    }
  }

  return (
    <DiscoverFromResultContext.Provider value={source ? selection(source) : null}>
      {children}
    </DiscoverFromResultContext.Provider>
  )
}
