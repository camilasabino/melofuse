import { Unplug } from 'lucide-react'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { Notice } from '@/components/ui/notice'
import { useT } from '@/i18n/use-t'

export function ReconnectNotice() {
  const t = useT()

  return (
    <Notice
      icon={Unplug}
      role="alert"
      action={<ConnectSpotifyButton variant="secondary" />}
    >
      {t('reconnect.expired')}
    </Notice>
  )
}
