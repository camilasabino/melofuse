import { Unplug } from 'lucide-react'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { useT } from '@/i18n/use-t'

export function ReconnectNotice() {
  const t = useT()

  return (
    <div
      role="alert"
      className="notice mb-6 flex max-w-3xl flex-wrap items-center gap-3 pl-5 pr-3 py-3"
    >
      <Unplug aria-hidden className="size-4 shrink-0 text-ink-secondary" />
      <p className="min-w-0 flex-1 text-support text-ink-body">{t('reconnect.expired')}</p>
      <ConnectSpotifyButton variant="secondary" />
    </div>
  )
}
