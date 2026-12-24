import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { DocumentPage } from '@/components/layout/document-page'
import { buttonVariants } from '@/components/ui/button'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useT } from '@/i18n/use-t'
import { APP_HOME_PATH } from '@/lib/app-routes'

export function SpotifyAccessPage() {
  const t = useT()
  const { isResolved, canGenerate } = useCapabilities()
  const isOpen = isResolved && canGenerate
  useDocumentTitle(t('spotifyAccess.title'))

  return (
    <DocumentPage
      title={t('spotifyAccess.title')}
      intro={t(isOpen ? 'spotifyAccess.intro' : 'restricted.accessIntro')}
    >
      <article className="document-sheet document-sheet-split max-w-5xl">
        <section className="document-section">
          <h2 className="type-panel-title text-ink">{t('spotifyAccess.whyTitle')}</h2>
          <p>{t('spotifyAccess.whyBody')}</p>
          <p>{t('spotifyAccess.retry')}</p>
        </section>
        <section className="document-section">
          <h2 className="type-panel-title text-ink">
            {t('spotifyAccess.optionsTitle')}
          </h2>
          <h3 className="pt-1 type-heading text-ink">
            {t('spotifyAccess.withoutTitle')}
          </h3>
          <p>
            {t(isOpen ? 'spotifyAccess.withoutBody' : 'restricted.accessWithoutBody')}
          </p>
          <h3 className="pt-3 type-heading text-ink">{t('spotifyAccess.withTitle')}</h3>
          <p>{t(isOpen ? 'spotifyAccess.withBody' : 'restricted.accessWithBody')}</p>
          <p>{t('spotifyAccess.privatePlaylists')}</p>
          <p>{t('spotifyAccess.otherAccount')}</p>
        </section>
      </article>
      <Link to={APP_HOME_PATH} className={buttonVariants({ size: 'lg' })}>
        {t('spotifyAccess.continue')}
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </DocumentPage>
  )
}
