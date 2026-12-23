import { useEffect, useState } from 'react'
import type { MessageKey } from '@/i18n/messages'
import type { PlaylistRunFeature } from '@/stores/playlist-run-store'

type SlowHint = Readonly<{ afterMs: number; key: MessageKey }>

const STILL_GOING: SlowHint = {
  afterMs: 150_000,
  key: 'create.workingHintVeryLong',
}

const SLOW_HINTS: Readonly<Record<PlaylistRunFeature, readonly SlowHint[]>> = {
  mix: [
    { afterMs: 30_000, key: 'create.workingHintSlow' },
    { afterMs: 75_000, key: 'create.workingHintLong' },
    STILL_GOING,
  ],
  discover: [STILL_GOING],
}

export function useSlowRunHint(
  feature: PlaylistRunFeature,
  startedAt: number | null,
): MessageKey | null {
  const [now, setNow] = useState(() => Date.now())
  const hints = SLOW_HINTS[feature]

  useEffect(() => {
    if (startedAt === null) {
      return
    }
    const timers = hints
      .map(({ afterMs }) => startedAt + afterMs - Date.now())
      .filter((wait) => wait > 0)
      .map((wait) => window.setTimeout(() => setNow(Date.now()), wait))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [hints, startedAt])

  if (startedAt === null) {
    return null
  }
  return hints.findLast(({ afterMs }) => now - startedAt >= afterMs)?.key ?? null
}
