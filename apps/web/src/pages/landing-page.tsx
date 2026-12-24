import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthError } from '@/hooks/use-auth-error'
import { useCapabilities } from '@/hooks/use-capabilities'
import { MelofuseLogo } from '@/components/brand/melofuse-mark'
import { AuthErrorNotice } from '@/components/layout/auth-error-notice'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { SpotifyAccessLink } from '@/components/layout/spotify-access-link'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { BrandPageHeader } from '@/components/layout/brand-page-header'
import { LandingActions } from '@/components/landing/landing-actions'
import { LandingHero } from '@/components/landing/landing-hero'
import { WaysToStart } from '@/components/landing/ways-to-start'
import { Footer } from '@/components/layout/footer'
import { useT } from '@/i18n/use-t'
import { isAiCreationEnabled } from '@/lib/ai-creation'
import { clearAppReturnTarget } from '@/lib/app-return-target'
import { APP_HOME_PATH } from '@/lib/app-routes'
import { cn, shellGutter } from '@/lib/utils'

export function LandingPage() {
  const capabilities = useCapabilities()
  const isAuthenticated = capabilities.mode === 'spotify'
  const isRestricted = capabilities.isResolved && !capabilities.canGenerate
  const showConnect =
    capabilities.isResolved && !isAuthenticated && capabilities.canGenerate
  const {
    error: authError,
    hasReport: hasAuthReport,
    dismiss: dismissAuthError,
  } = useAuthError()
  const t = useT()

  useEffect(() => {
    if (hasAuthReport) {
      clearAppReturnTarget()
    }
  }, [hasAuthReport])

  if (capabilities.isResolved && isAuthenticated && !hasAuthReport) {
    return <Navigate to={APP_HOME_PATH} replace />
  }

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip">
      <div aria-hidden className="club-light" />
      <BrandPageHeader>
        <LanguageSwitcher />
        {showConnect ? <ConnectSpotifyButton compact /> : null}
      </BrandPageHeader>

      {authError ? (
        <div className={cn(shellGutter, 'relative z-20 w-full')}>
          <AuthErrorNotice error={authError} onDismiss={dismissAuthError} />
        </div>
      ) : null}

      <main tabIndex={-1} className="relative z-10 flex-1 outline-none">
        <section className={cn(shellGutter, 'landing-stage')}>
          <LandingHero />
          <LandingActions capabilities={capabilities} />
          <div className="landing-notes">
            <p className="type-lede text-ink">
              {t(
                isAiCreationEnabled()
                  ? 'brand.descriptionWithAi'
                  : 'brand.description',
              )}
            </p>
            {isAuthenticated ? null : (
              <p
                aria-hidden={!capabilities.isResolved || undefined}
                className={cn(
                  'text-label font-normal text-ink-secondary',
                  !capabilities.isResolved && 'invisible',
                )}
              >
                {t(isRestricted ? 'restricted.landingNote' : 'landing.accessNote')}{' '}
                <SpotifyAccessLink />
              </p>
            )}
          </div>
        </section>

        <div className={shellGutter}>
          <WaysToStart isRestricted={isRestricted} />
        </div>

        <section className={cn(shellGutter, 'landing-closing')}>
          <MelofuseLogo lockup="stacked" decorative className="h-36 sm:h-44" />
          <LandingActions capabilities={capabilities} />
        </section>
      </main>

      <Footer />
    </div>
  )
}
