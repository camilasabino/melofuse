import { useEffect, useState } from 'react'

type ReelsModule = typeof import('./melofusing-reels')

let loaded: ReelsModule | undefined

async function loadReels(): Promise<ReelsModule> {
  loaded = await import('./melofusing-reels')
  return loaded
}

export function useMelofusingReels() {
  const [reels, setReels] = useState(loaded)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!reels) {
      void loadReels().then(setReels, () => setFailed(true))
    }
  }, [reels])

  return { Reels: reels?.MelofusingReels ?? null, failed }
}
