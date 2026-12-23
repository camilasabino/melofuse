import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Handwritten } from '@/components/brand/handwritten'
import { BrandPageHeader } from '@/components/layout/brand-page-header'
import { Footer } from '@/components/layout/footer'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { buttonVariants } from '@/components/ui/button'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useT } from '@/i18n/use-t'
import { APP_HOME_PATH } from '@/lib/app-routes'
import { cn, shellGutter } from '@/lib/utils'

export function SpotifyAccessPage() {
  const t = useT()
  const { isResolved, canGenerate } = useCapabilities()
  const isOpen = isResolved && canGenerate
  useDocumentTitle(t('spotifyAccess.title'))

  return (
    <div className="flex min-h-svh flex-col">
      <BrandPageHeader>
        <LanguageSwitcher />
      </BrandPageHeader>
      <main tabIndex={-1} className={cn(shellGutter, 'flex-1 pb-16 outline-none')}>
        <article className="mx-auto w-full max-w-prose space-y-10">
          <header className="space-y-3">
            <h1 className="tape type-headline">
              <Handwritten>{t('spotifyAccess.title')}</Handwritten>
            </h1>
            <p className="leading-relaxed text-ink-body">{t(
                isOpen ? 'spotifyAccess.intro' : 'restricted.accessIntro',
              )}</p>
          </header>
          <section className="space-y-3">
            <h2 className="type-panel-title text-ink">
              {t('spotifyAccess.whyTitle')}
            </h2>
            <p className="leading-relaxed text-ink-body">{t('spotifyAccess.whyBody')}</p>
            <p className="leading-relaxed text-ink-body">{t('spotifyAccess.retry')}</p>
          </section>
          <section className="space-y-3">
            <h2 className="type-panel-title text-ink">
              {t('spotifyAccess.optionsTitle')}
            </h2>
            <h3 className="pt-1 type-heading text-ink">
              {t('spotifyAccess.withoutTitle')}
            </h3>
            <p className="leading-relaxed text-ink-body">
              {t(
                isOpen ? 'spotifyAccess.withoutBody' : 'restricted.accessWithoutBody',
              )}
            </p>
            <h3 className="pt-3 type-heading text-ink">
              {t('spotifyAccess.withTitle')}
            </h3>
            <p className="leading-relaxed text-ink-body">{t(
                isOpen ? 'spotifyAccess.withBody' : 'restricted.accessWithBody',
              )}</p>
            <p className="leading-relaxed text-ink-body">
              {t('spotifyAccess.privatePlaylists')}
            </p>
            <p className="leading-relaxed text-ink-body">
              {t('spotifyAccess.otherAccount')}
            </p>
          </section>
          <p>
            <Link
              to={APP_HOME_PATH}
              className={cn(buttonVariants({ size: 'lg' }))}
            >
              {t('spotifyAccess.continue')}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </p>
        </article>
      </main>
      <Footer />
    </div>
  )
}
