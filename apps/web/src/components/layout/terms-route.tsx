import { Outlet } from 'react-router-dom'
import { RouteLoading } from '@/components/layout/route-loading'
import { SessionUnreachable } from '@/components/layout/session-unreachable'
import { TermsAgreementForm } from '@/components/layout/terms-agreement-form'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
import { panelVariants } from '@/components/ui/panel-styles'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useTerms } from '@/hooks/use-terms'
import { useT } from '@/i18n/use-t'
import { useAuthStore } from '@/stores/auth-store'

export function TermsRoute() {
  const { isResolved, canGenerate } = useCapabilities()
  const { accepted } = useTerms()
  const sessionUnreachable = useAuthStore((state) => state.sessionUnreachable)

  if (!isResolved) {
    return <RouteLoading />
  }

  if (sessionUnreachable) {
    return <SessionUnreachable />
  }

  return canGenerate && !accepted ? <TermsGate /> : <Outlet />
}

function TermsGate() {
  const t = useT()
  const { version } = useTerms()
  useDocumentTitle(t('terms.gateTitle'))

  return (
    <PageContainer width="form">
      <PageHeader
        title={t('terms.gateTitle')}
        description={t('terms.gateIntro', { version })}
      />
      <div className={panelVariants({ className: 'max-w-2xl p-5 sm:p-6' })}>
        <TermsAgreementForm
          acceptLabel={t('terms.accept')}
          onAccepted={() => undefined}
        />
      </div>
      <p className="max-w-2xl text-support leading-relaxed text-ink-secondary">
        {t('terms.declineNote')}
      </p>
    </PageContainer>
  )
}
