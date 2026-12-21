import { afterEach, describe, expect, it } from 'vitest'
import messagesSource from './messages.ts?raw'
import {
  ensureLocaleReady,
  getLoadedDictionary,
  loadLocale,
  resetLocaleCatalogForTests,
  setLocaleLoaderForTests,
  translate,
} from './catalog'
import { en } from './locales/en'
import { es } from './locales/es'
import { pt } from './locales/pt'

afterEach(async () => {
  resetLocaleCatalogForTests()
  await Promise.all([loadLocale('es'), loadLocale('pt')])
})

describe('locale catalog', () => {
  it('keeps English available without a network load', async () => {
    await expect(loadLocale('en')).resolves.toMatchObject({
      'brand.tagline': en['brand.tagline'],
    })
    expect(getLoadedDictionary('en')?.['brand.tagline']).toBe(en['brand.tagline'])
  })

  it('reuses a dictionary already loaded in the session', async () => {
    const first = await loadLocale('es')
    const second = await loadLocale('es')

    expect(second).toBe(first)
    expect(first['brand.tagline']).toBe(es['brand.tagline'])
  })

  it('falls back to English and then to the key', async () => {
    resetLocaleCatalogForTests()

    expect(translate('es', 'brand.tagline')).toBe(en['brand.tagline'])
    expect(translate('en', 'brand.tagline')).toBe(en['brand.tagline'])
    expect(
      translate('en', 'missing.key' as keyof typeof en),
    ).toBe('missing.key')
  })

  it('returns English when the requested locale fails to load', async () => {
    resetLocaleCatalogForTests()
    setLocaleLoaderForTests('pt', () => Promise.reject(new Error('offline')))

    await expect(ensureLocaleReady('pt')).resolves.toBe('en')
    expect(getLoadedDictionary('pt')).toBeUndefined()
    expect(translate('pt', 'brand.tagline')).toBe(en['brand.tagline'])
  })

  it('loads Portuguese on demand', async () => {
    resetLocaleCatalogForTests()

    await expect(loadLocale('pt')).resolves.toMatchObject({
      'brand.tagline': pt['brand.tagline'],
    })
  })

  it('keeps the runtime message module free of static locale dictionaries', () => {
    expect(messagesSource).toMatch(
      /export type \{ MessageKey \} from '\.\/locales\/en'/,
    )
    expect(messagesSource).not.toMatch(/import \{[^}]+\} from '\.\/locales\//)
    expect(messagesSource).not.toMatch(/export const messages/)
  })
})
