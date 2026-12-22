import { useState } from 'react'
import {
  UNHEARD,
  useListeningStore,
  type ListeningPosition,
} from '@/stores/listening-store'

export type ListeningMemory = Readonly<{
  position: ListeningPosition
  remember: (change: Partial<ListeningPosition>) => void
}>

export function useListeningPosition(resultKey?: string): ListeningMemory {
  const [local, setLocal] = useState(UNHEARD)
  const stored = useListeningStore((state) =>
    resultKey === undefined ? undefined : state.positions[resultKey],
  )
  const rememberResult = useListeningStore((state) => state.remember)

  if (resultKey === undefined) {
    return {
      position: local,
      remember: (change) => setLocal((current) => ({ ...current, ...change })),
    }
  }

  return {
    position: stored ?? UNHEARD,
    remember: (change) => rememberResult(resultKey, change),
  }
}
