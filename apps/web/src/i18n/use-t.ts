import { useCallback, useSyncExternalStore } from 'react'
import {
  getCatalogVersion,
  subscribeCatalog,
  translate,
} from './catalog'
import type { MessageKey } from './messages'
import { useLocaleStore } from './use-locale'

type Vars = Record<string, string | number>

export function useT() {
  const locale = useLocaleStore((s) => s.locale)
  useSyncExternalStore(subscribeCatalog, getCatalogVersion, getCatalogVersion)

  return useCallback(
    (key: MessageKey, vars?: Vars): string => translate(locale, key, vars),
    [locale],
  )
}
