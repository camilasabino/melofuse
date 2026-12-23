import { create } from 'zustand'
import type { SideId } from '@/components/playlist/track-sides'

export type ListeningPosition = Readonly<{
  trackId: string | null
  expanded: boolean
  side: SideId
  playing: boolean
}>

export const UNHEARD: ListeningPosition = {
  trackId: null,
  expanded: false,
  side: 'a',
  playing: false,
}

type ListeningState = Readonly<{
  positions: Readonly<Record<string, ListeningPosition>>
  remember: (resultKey: string, change: Partial<ListeningPosition>) => void
  reset: () => void
}>

export const useListeningStore = create<ListeningState>((set) => ({
  positions: {},
  remember: (resultKey, change) =>
    set(({ positions }) => ({
      positions: {
        ...positions,
        [resultKey]: { ...(positions[resultKey] ?? UNHEARD), ...change },
      },
    })),
  reset: () => set({ positions: {} }),
}))
