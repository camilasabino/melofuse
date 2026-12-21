import { useEffect, useState, type ReactNode } from 'react'
import { getLoadedDictionary } from './catalog'
import { prepareLocale, useLocaleStore } from './use-locale'

export function LocaleBoot({ children }: Readonly<{ children: ReactNode }>) {
  const locale = useLocaleStore((state) => state.locale)
  const [ready, setReady] = useState(() => Boolean(getLoadedDictionary(locale)))

  useEffect(() => {
    if (ready) {
      return
    }

    let cancelled = false
    void prepareLocale().then(() => {
      if (!cancelled) {
        setReady(true)
      }
    })

    return () => {
      cancelled = true
    }
  }, [ready])

  if (!ready) {
    return null
  }

  return children
}
