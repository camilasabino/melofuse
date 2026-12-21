export type { MessageKey } from './locales/en'

export type Locale = 'en' | 'es' | 'pt'

export const LOCALES: Locale[] = ['en', 'es', 'pt']

export function isLocale(value: string): value is Locale {
  return (LOCALES as string[]).includes(value)
}
