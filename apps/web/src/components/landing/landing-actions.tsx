import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { buttonVariants } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { APP_HOME_PATH } from '@/lib/app-routes'
import type { AppCapabilities } from '@/lib/capabilities'

export function LandingActions({
  capabilities,
}: Readonly<{ capabilities: AppCapabilities }>) {
  const t = useT()

  if (!capabilities.isResolved) {
    return <div className="landing-keys" />
  }

  if (capabilities.mode === 'spotify') {
    return (
      <div className="landing-keys">
        <Link to={APP_HOME_PATH} className={buttonVariants({ size: 'lg' })}>
          {t('landing.ctaOpenApp')}
          <ArrowRight aria-hidden className="size-4.5" />
        </Link>
      </div>
    )
  }

  return (
    <div className="landing-keys">
      {capabilities.canGenerate ? (
        <>
          <Link to={APP_HOME_PATH} className={buttonVariants({ size: 'lg' })}>
            {t('landing.ctaGuest')}
            <ArrowRight aria-hidden className="size-4.5" />
          </Link>
          <ConnectSpotifyButton size="lg" variant="secondary" />
        </>
      ) : (
        <ConnectSpotifyButton size="lg" variant="default" />
      )}
    </div>
  )
}
