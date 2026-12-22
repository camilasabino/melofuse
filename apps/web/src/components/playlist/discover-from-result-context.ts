import { createContext, useContext } from 'react'
import type { TrackDto } from '@melofuse/contracts'
import type { CreditedArtist } from './discover-seed-handoff'

export type DiscoverFromResult = {
  selectTrack: (track: TrackDto) => void
  selectArtist: (artist: CreditedArtist) => void
}

export const DiscoverFromResultContext = createContext<DiscoverFromResult | null>(null)

export function useDiscoverFromResult(): DiscoverFromResult | null {
  return useContext(DiscoverFromResultContext)
}
