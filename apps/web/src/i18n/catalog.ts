import { en, type MessageKey } from './locales/en'
import type { Locale } from './messages'

export type Dictionary = Record<MessageKey, string>

type Vars = Record<string, string | number>
type LocaleLoader = () => Promise<Dictionary>

const english = en as Dictionary

const defaultLoaders: Record<Exclude<Locale, 'en'>, LocaleLoader> = {
  es: () => import('./locales/es').then((module) => module.es),
  pt: () => import('./locales/pt').then((module) => module.pt),
}

let loaders: Record<Exclude<Locale, 'en'>, LocaleLoader> = { ...defaultLoaders }

const loaded: Partial<Record<Locale, Dictionary>> = {
  en: english,
}

const inflight = new Map<Locale, Promise<Dictionary>>()
const listeners = new Set<() => void>()

let catalogVersion = 0

function notifyCatalog() {
  catalogVersion += 1
  for (const listener of listeners) {
    listener()
  }
}

export function getCatalogVersion() {
  return catalogVersion
}

export function subscribeCatalog(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getLoadedDictionary(locale: Locale): Dictionary | undefined {
  return loaded[locale]
}

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Vars,
): string {
  const active = loaded[locale]
  let text: string = active?.[key] ?? english[key] ?? key
  if (!vars) {
    return text
  }
  for (const [name, value] of Object.entries(vars)) {
    text = text.replaceAll(`{${name}}`, String(value))
  }
  return text
}

export function loadLocale(locale: Locale): Promise<Dictionary> {
  const existing = loaded[locale]
  if (existing) {
    return Promise.resolve(existing)
  }

  const pending = inflight.get(locale)
  if (pending) {
    return pending
  }

  if (locale === 'en') {
    return Promise.resolve(english)
  }

  const promise = loaders[locale]()
    .then((dictionary) => {
      loaded[locale] = dictionary
      inflight.delete(locale)
      notifyCatalog()
      return dictionary
    })
    .catch((error: unknown) => {
      inflight.delete(locale)
      throw error
    })

  inflight.set(locale, promise)
  return promise
}

export async function ensureLocaleReady(locale: Locale): Promise<Locale> {
  try {
    await loadLocale(locale)
    return locale
  } catch {
    return 'en'
  }
}

export function resetLocaleCatalogForTests() {
  delete loaded.es
  delete loaded.pt
  inflight.clear()
  loaders = { ...defaultLoaders }
  notifyCatalog()
}

export function setLocaleLoaderForTests(
  locale: Exclude<Locale, 'en'>,
  loader: LocaleLoader,
) {
  loaders[locale] = loader
}
