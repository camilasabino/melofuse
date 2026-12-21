import type { Plugin } from 'vite'

const LOCALE_MODULES = {
  es: '/i18n/locales/es.ts',
  pt: '/i18n/locales/pt.ts',
} as const

const ENTRY_DOCUMENT = 'index.html'

export function localePreloadPlugin(): Plugin {
  return {
    name: 'melofuse-locale-preload',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const urls: Partial<Record<keyof typeof LOCALE_MODULES, string>> = {}

        for (const [fileName, item] of Object.entries(bundle)) {
          if (item.type !== 'chunk') {
            continue
          }
          const moduleIds = Object.keys(item.modules).map((id) =>
            id.replaceAll('\\', '/'),
          )
          for (const [locale, suffix] of Object.entries(LOCALE_MODULES)) {
            if (moduleIds.some((id) => id.endsWith(suffix))) {
              urls[locale as keyof typeof LOCALE_MODULES] = `/${fileName}`
            }
          }
        }

        if (!urls.es || !urls.pt) {
          throw new Error('Locale chunks for es and pt were not emitted.')
        }

        const entry = bundle[ENTRY_DOCUMENT]
        if (entry?.type !== 'asset') {
          throw new Error(`${ENTRY_DOCUMENT} is missing from the build output.`)
        }

        entry.source = injectLocalePreload(String(entry.source), {
          es: urls.es,
          pt: urls.pt,
        })
      },
    },
  }
}

export function injectLocalePreload(
  html: string,
  urls: Readonly<{ es: string; pt: string }>,
) {
  const script = `    <script>
      ;(function () {
        var urls = ${JSON.stringify(urls)}
        function pickLocale() {
          var fromUrl = null
          try {
            fromUrl = new URLSearchParams(location.search).get('lang')
          } catch (error) {}
          if (fromUrl) {
            fromUrl = fromUrl.trim().toLowerCase()
            if (fromUrl === 'es' || fromUrl === 'pt') {
              return fromUrl
            }
            if (fromUrl === 'en') {
              return 'en'
            }
          }
          var stored = null
          try {
            stored = localStorage.getItem('melofuse.locale')
          } catch (error) {}
          if (stored === 'es' || stored === 'pt' || stored === 'en') {
            return stored
          }
          var lang = (navigator.language || 'en').toLowerCase()
          return lang.indexOf('pt') === 0 ? 'pt' : lang.indexOf('es') === 0 ? 'es' : 'en'
        }
        var locale = pickLocale()
        var href = urls[locale]
        if (!href) {
          return
        }
        var link = document.createElement('link')
        link.rel = 'modulepreload'
        link.href = href
        document.head.appendChild(link)
      })()
    </script>
`
  if (!html.includes('<head>')) {
    throw new Error('index.html is missing <head>.')
  }
  // Resolve and preload the active dictionary before the entry module starts.
  return html.replace('<head>', `<head>\n${script}`)
}
