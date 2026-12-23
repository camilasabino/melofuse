import { Unplug } from 'lucide-react'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { panelVariants } from '@/components/ui/panel-styles'
import { useT } from '@/i18n/use-t'

export function ReconnectNotice() {
  const t = useT()

  return (
    <div
      role="alert"
      className={panelVariants({
        material: 'card',
        className: 'mb-6 flex max-w-3xl flex-wrap items-center gap-3 px-4 py-3',
      })}
    >
      <Unplug aria-hidden className="size-4 shrink-0 text-accent-fg" />
      <p className="min-w-0 flex-1 text-support text-ink-body">{t('reconnect.expired')}</p>
      <ConnectSpotifyButton variant="secondary" />
    </div>
  )
}
