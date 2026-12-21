import { SpotifyArtwork } from '@/components/brand/spotify-artwork'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

import type { GuestArtwork } from './generation-result-helpers'
import { PlaylistCoverFallback } from './playlist-cover-fallback'

export function GuestCover({
  artwork,
  fallbackId,
}: Readonly<{ artwork: GuestArtwork | null; fallbackId: string }>) {
  const t = useT()
  if (artwork) {
    return (
      <a
        href={artwork.spotifyUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('guestResult.openArtworkInSpotify')}
        title={t('guestResult.openArtworkInSpotify')}
        className={cn('shrink-0 rounded-[4px] lg:rounded-[8px]', focusRing)}
      >
        <SpotifyArtwork src={artwork.imageUrl} className="size-20 sm:size-24" />
      </a>
    )
  }
  return (
    <PlaylistCoverFallback id={fallbackId} className="size-20 sm:size-24" />
  )
}
