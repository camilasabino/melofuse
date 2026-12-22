import { create } from 'zustand'

export type ListeningPosition = Readonly<{
  trackId: string | null
  expanded: boolean
}>

export const UNHEARD: ListeningPosition = { trackId: null, expanded: false }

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
