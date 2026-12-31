import { Link } from 'react-router-dom'
import { CircleAlert } from 'lucide-react'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { buttonVariants } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useT } from '@/i18n/use-t'
import type { MessageKey } from '@/i18n/messages'
import type { AuthError } from '@/lib/auth-error'
import { SPOTIFY_ACCESS_PATH } from '@/lib/app-routes'

const MESSAGE_KEYS: Record<AuthError, MessageKey> = {
  access_denied: 'authError.denied',
  access_restricted: 'authError.restricted',
  connection_failed: 'authError.failed',
  invalid_state: 'authError.expired',
  terms_required: 'authError.termsRequired',
}

const RESTRICTED_MESSAGE_KEYS: Record<AuthError, MessageKey> = {
  ...MESSAGE_KEYS,
  access_denied: 'restricted.authDenied',
  access_restricted: 'restricted.authRestricted',
  connection_failed: 'restricted.authFailed',
}

export function AuthErrorNotice({
  error,
  onDismiss,
}: Readonly<{
  error: AuthError
  onDismiss: () => void
}>) {
  const t = useT()
  const { canGenerate } = useCapabilities()
  const messageKeys = canGenerate ? MESSAGE_KEYS : RESTRICTED_MESSAGE_KEYS

  return (
    <Notice
      icon={CircleAlert}
      role="status"
      className="mx-auto max-w-3xl"
      action={<AuthErrorRecovery error={error} />}
      dismiss={{ label: t('authError.dismiss'), onDismiss }}
    >
      {t(messageKeys[error])}
    </Notice>
  )
}

function AuthErrorRecovery({ error }: Readonly<{ error: AuthError }>) {
  const t = useT()

  switch (error) {
    case 'access_restricted':
      return (
        <Link
          to={SPOTIFY_ACCESS_PATH}
          className={buttonVariants({ variant: 'secondary', size: 'sm' })}
        >
          {t('authError.moreInfo')}
        </Link>
      )
    case 'access_denied':
    case 'connection_failed':
    case 'invalid_state':
    case 'terms_required':
      return <ConnectSpotifyButton variant="secondary" />
    default: {
      const unexpected: never = error
      return unexpected
    }
  }
}
