import type { TrackDto } from '@melofuse/contracts'
import { SpotifyIcon } from '@/components/brand/spotify-mark'
import { SpotifyLink } from '@/components/brand/spotify-link'
import { useT } from '@/i18n/use-t'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { formatCreditedArtists, toSpotifyUrl } from '@/lib/utils'

export function TrackSpotifyLink({ track }: Readonly<{ track: TrackDto }>) {
  const t = useT()
  const href = toSpotifyUrl(trackSpotifyUrl(track))
  if (!href) {
    return <span aria-hidden className="size-11 shrink-0" />
  }

  return (
    <SpotifyLink
      href={href}
      label={t('guestResult.openTrackInSpotify', {
        track: track.name,
        artists: formatCreditedArtists(track),
      })}
      title={t('preview.openInSpotify')}
      icon={<SpotifyIcon />}
      className="size-11"
    />
  )
}
