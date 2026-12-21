import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { LocaleBoot } from '@/i18n/locale-boot'
import {
  getLoadedDictionary,
  loadLocale,
  resetLocaleCatalogForTests,
  setLocaleLoaderForTests,
} from '@/i18n/catalog'
import { DOCUMENT_TITLE, prepareLocale, useLocaleStore } from '@/i18n/use-locale'
import { useT } from '@/i18n/use-t'
import { es } from '@/i18n/locales/es'
import { pt } from '@/i18n/locales/pt'

function Tagline() {
  const t = useT()
  return <h1>{t('brand.tagline')}</h1>
}

function renderLocaleUi() {
  return render(
    <MemoryRouter>
      <Tagline />
      <LanguageSwitcher />
    </MemoryRouter>,
  )
}

async function restoreLocales() {
  resetLocaleCatalogForTests()
  await Promise.all([loadLocale('es'), loadLocale('pt')])
  useLocaleStore.getState().setLocale('en')
}

afterEach(async () => {
  await restoreLocales()
  localStorage.clear()
})

describe('active locale loading', () => {
  it.each([
    ['en', 'Fuse the music you love into new playlists.', 'en'],
    ['es', es['brand.tagline'], 'es'],
    ['pt', pt['brand.tagline'], 'pt-BR'],
  ] as const)('renders the first visit in %s', async (locale, tagline, lang) => {
    useLocaleStore.getState().setLocale(locale)
    renderLocaleUi()

    expect(screen.getByRole('heading', { name: tagline })).toBeVisible()
    expect(document.documentElement.lang).toBe(lang)
    expect(document.title).toBe(DOCUMENT_TITLE[locale])
    expect(screen.queryByText('brand.tagline')).not.toBeInTheDocument()
  })

  it('switches language in every direction without showing keys', async () => {
    const user = userEvent.setup()
    useLocaleStore.getState().setLocale('en')
    renderLocaleUi()

    for (const [name, tagline, lang] of [
      ['Español', es['brand.tagline'], 'es'],
      ['Português', pt['brand.tagline'], 'pt-BR'],
      ['English', 'Fuse the music you love into new playlists.', 'en'],
      ['Português', pt['brand.tagline'], 'pt-BR'],
      ['Español', es['brand.tagline'], 'es'],
      ['English', 'Fuse the music you love into new playlists.', 'en'],
    ] as const) {
      await user.click(screen.getByRole('button', { name: /Language:|Idioma:/ }))
      await user.click(screen.getByRole('menuitemradio', { name }))
      expect(await screen.findByRole('heading', { name: tagline })).toBeVisible()
      expect(document.documentElement.lang).toBe(lang)
      expect(screen.queryByText('brand.tagline')).not.toBeInTheDocument()
    }
  })

  it('keeps the latest language when switches overlap', async () => {
    resetLocaleCatalogForTests()
    let releaseEs: (() => void) | undefined
    let releasePt: (() => void) | undefined
    setLocaleLoaderForTests(
      'es',
      () =>
        new Promise((resolve) => {
          releaseEs = () => resolve(es)
        }),
    )
    setLocaleLoaderForTests(
      'pt',
      () =>
        new Promise((resolve) => {
          releasePt = () => resolve(pt)
        }),
    )
    useLocaleStore.getState().setLocale('en')
    renderLocaleUi()

    useLocaleStore.getState().setLocale('es')
    useLocaleStore.getState().setLocale('pt')
    releaseEs?.()
    await Promise.resolve()

    expect(useLocaleStore.getState().locale).toBe('en')
    expect(
      screen.getByRole('heading', {
        name: 'Fuse the music you love into new playlists.',
      }),
    ).toBeVisible()

    releasePt?.()
    await waitFor(() => {
      expect(useLocaleStore.getState().locale).toBe('pt')
    })
    expect(screen.getByRole('heading', { name: pt['brand.tagline'] })).toBeVisible()
    expect(getLoadedDictionary('es')?.['brand.tagline']).toBe(es['brand.tagline'])
  })

  it('keeps the current language when a switch fails to load', async () => {
    resetLocaleCatalogForTests()
    setLocaleLoaderForTests('es', () => Promise.reject(new Error('offline')))
    useLocaleStore.getState().setLocale('en')
    renderLocaleUi()

    useLocaleStore.getState().setLocale('es')
    await Promise.resolve()
    await Promise.resolve()

    expect(useLocaleStore.getState().locale).toBe('en')
    expect(
      screen.getByRole('heading', {
        name: 'Fuse the music you love into new playlists.',
      }),
    ).toBeVisible()
    expect(localStorage.getItem('melofuse.locale')).toBe('en')
  })

  it('does not paint English while the boot locale is still loading', async () => {
    resetLocaleCatalogForTests()
    let releaseEs: (() => void) | undefined
    setLocaleLoaderForTests(
      'es',
      () =>
        new Promise((resolve) => {
          releaseEs = () => resolve(es)
        }),
    )
    useLocaleStore.setState({ locale: 'es' })
    render(
      <MemoryRouter>
        <LocaleBoot>
          <Tagline />
        </LocaleBoot>
      </MemoryRouter>,
    )

    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Fuse the music you love into new playlists.'),
    ).not.toBeInTheDocument()

    releaseEs?.()
    expect(
      await screen.findByRole('heading', { name: es['brand.tagline'] }),
    ).toBeVisible()
  })

  it('falls back to English when the boot locale cannot load', async () => {
    resetLocaleCatalogForTests()
    setLocaleLoaderForTests('es', () => Promise.reject(new Error('offline')))
    useLocaleStore.setState({ locale: 'es' })

    await prepareLocale()

    expect(useLocaleStore.getState().locale).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    renderLocaleUi()
    expect(
      screen.getByRole('heading', {
        name: 'Fuse the music you love into new playlists.',
      }),
    ).toBeVisible()
  })
})
