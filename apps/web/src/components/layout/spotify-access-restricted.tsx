import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { SpotifyAccessLink } from '@/components/layout/spotify-access-link'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useT } from '@/i18n/use-t'

export function SpotifyAccessActions() {
  const { mode } = useCapabilities()

  return (
    <div className="key-row flex flex-wrap gap-x-5 gap-y-3 [--key-drop:7px]">
      {mode === 'guest' ? (
        <ConnectSpotifyButton size="lg" variant="secondary" />
      ) : null}
      <SpotifyAccessLink />
    </div>
  )
}

export function SpotifyAccessRestricted() {
  const t = useT()
  const { mode } = useCapabilities()
  useDocumentTitle(t('spotifyAccess.title'))

  return (
    <PageContainer>
      <PageHeader
        title={t('restricted.title')}
        description={t(
          mode === 'guest' ? 'restricted.guestBody' : 'restricted.accountBody',
        )}
      />
      <SpotifyAccessActions />
    </PageContainer>
  )
}
