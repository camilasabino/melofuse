import { create } from 'zustand'
import { applyRouteMetadata, DOCUMENT_TITLE } from '@/lib/site-metadata'
import {
  ensureLocaleReady,
  getLoadedDictionary,
  loadLocale,
} from './catalog'
import { isLocale, type Locale } from './messages'

export { DOCUMENT_TITLE }

const STORAGE_KEY = 'melofuse.locale'

const LOCALE_QUERY_PARAM = 'lang'

let switchGeneration = 0

function readStoredLocale(): Locale | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && isLocale(stored)) {
      return stored
    }
  } catch {
    void 0
  }
  return null
}

function persistLocale(locale: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    void 0
  }
}

export function parseLocaleFromSearch(search: string): Locale | null {
  const value = new URLSearchParams(search).get(LOCALE_QUERY_PARAM)?.trim().toLowerCase()
  return value && isLocale(value) ? value : null
}

export function detectLocale(): Locale {
  if (typeof window !== 'undefined') {
    const fromUrl = parseLocaleFromSearch(window.location.search)
    if (fromUrl) {
      persistLocale(fromUrl)
      return fromUrl
    }
  }
  const stored = readStoredLocale()
  if (stored) {
    return stored
  }
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.toLowerCase()
    if (lang.startsWith('pt')) {
      return 'pt'
    }
    if (lang.startsWith('es')) {
      return 'es'
    }
  }
  return 'en'
}

function syncDocumentLocale(locale: Locale) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return
  }
  applyRouteMetadata(window.location.pathname, locale)
}

function commitLocale(locale: Locale) {
  persistLocale(locale)
  syncDocumentLocale(locale)
  useLocaleStore.setState({ locale })
}

async function applyLocale(locale: Locale, generation: number) {
  try {
    await loadLocale(locale)
  } catch {
    return
  }
  if (generation !== switchGeneration) {
    return
  }
  commitLocale(locale)
}

type LocaleState = {
  locale: Locale
  setLocale: (locale: Locale) => void
}

export const useLocaleStore = create<LocaleState>(() => ({
  locale: detectLocale(),
  setLocale: (locale) => {
    const generation = ++switchGeneration
    if (getLoadedDictionary(locale)) {
      commitLocale(locale)
      return
    }
    void applyLocale(locale, generation)
  },
}))

export async function prepareLocale() {
  const requested = useLocaleStore.getState().locale
  const generation = ++switchGeneration
  const ready = await ensureLocaleReady(requested)
  if (generation !== switchGeneration) {
    return
  }
  if (ready !== requested) {
    syncDocumentLocale(ready)
    useLocaleStore.setState({ locale: ready })
    return
  }
  syncDocumentLocale(ready)
}

syncDocumentLocale(useLocaleStore.getState().locale)
void loadLocale(useLocaleStore.getState().locale)
