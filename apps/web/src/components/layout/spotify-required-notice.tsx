import { Lock } from 'lucide-react'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { Notice } from '@/components/ui/notice'
import type { SpotifyOnlyFeature } from '@/lib/spotify-required'
import { useT } from '@/i18n/use-t'

export function SpotifyRequiredNotice({
  feature,
  onDismiss,
}: Readonly<{
  feature: SpotifyOnlyFeature
  onDismiss: () => void
}>) {
  const t = useT()

  return (
    <Notice
      icon={Lock}
      role="status"
      action={<ConnectSpotifyButton variant="secondary" />}
      dismiss={{ label: t('spotifyRequired.dismiss'), onDismiss }}
    >
      {feature === 'library'
        ? t('spotifyRequired.library')
        : t('spotifyRequired.stats')}
    </Notice>
  )
}
