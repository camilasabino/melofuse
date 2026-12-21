import { en } from './locales/en'
import { es } from './locales/es'
import { pt } from './locales/pt'
import type { Locale, MessageKey } from './messages'

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en: en as Record<MessageKey, string>,
  es,
  pt,
}
