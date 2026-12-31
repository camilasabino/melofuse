import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useTerms } from '@/hooks/use-terms'
import { useT } from '@/i18n/use-t'
import { ApiError } from '@/lib/api'
import { cn, focusRing } from '@/lib/utils'

const TERMS_VERSION_MISMATCH = 'TERMS_VERSION_MISMATCH'

const linkClass = cn(
  'inline-flex min-h-11 items-center rounded-control text-link underline underline-offset-4 transition-colors hover:text-ink',
  focusRing,
)

type TermsAgreementFormProps = Readonly<{
  acceptLabel: string
  onAccepted: () => void
  secondaryAction?: ReactNode
}>

export function TermsAgreementForm({
  acceptLabel,
  onAccepted,
  secondaryAction,
}: TermsAgreementFormProps) {
  const t = useT()
  const { accept } = useTerms()
  const checkboxId = useId()
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<'save' | 'version' | null>(null)

  async function submit() {
    if (!checked || busy) {
      return
    }
    setBusy(true)
    setFailed(null)
    try {
      await accept()
      onAccepted()
    } catch (error) {
      setFailed(
        error instanceof ApiError && error.code === TERMS_VERSION_MISMATCH
          ? 'version'
          : 'save',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          id={checkboxId}
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
          className="mt-0.5"
        />
        <label
          htmlFor={checkboxId}
          className="cursor-pointer text-support leading-relaxed text-ink"
        >
          {t('terms.checkbox')}
        </label>
      </div>
      <ul className="-mt-1.5 flex flex-wrap gap-x-6 pl-8.5 text-support">
        {(
          [
            ['/terms', 'terms.readTerms'],
            ['/privacy', 'terms.readPrivacy'],
          ] as const
        ).map(([to, label]) => (
          <li key={to}>
            <Link
              to={to}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {t(label)}
              <span className="sr-only"> {t('common.opensNewTab')}</span>
            </Link>
          </li>
        ))}
      </ul>
      {failed ? (
        <p role="alert" className="text-support leading-relaxed text-danger">
          {t(failed === 'version' ? 'terms.errorVersion' : 'terms.saveError')}
        </p>
      ) : null}
      <div className="flex gap-x-3 gap-y-1.5 max-sm:flex-col-reverse sm:justify-end sm:key-row">
        {secondaryAction}
        <Button type="submit" size="sm" disabled={!checked} loading={busy}>
          {busy ? t('terms.working') : acceptLabel}
        </Button>
      </div>
    </form>
  )
}
