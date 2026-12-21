import { useEffect, useState } from 'react'

export function useIsWaiting(retryAt: number | null | undefined): boolean {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!retryAt) {
      return
    }
    const remaining = retryAt - Date.now()
    if (remaining <= 0) {
      setNow(Date.now())
      return
    }
    const timer = window.setTimeout(() => setNow(Date.now()), remaining)
    return () => window.clearTimeout(timer)
  }, [retryAt])

  return retryAt != null && now < retryAt
}
