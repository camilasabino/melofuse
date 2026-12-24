import spotifyFullLogoUrl from '@/assets/spotify/Full_Logo_White_RGB.svg'
import spotifyIconOnLightUrl from '@/assets/spotify/Primary_Logo_Black_RGB.svg'
import spotifyIconUrl from '@/assets/spotify/Primary_Logo_White_RGB.svg'
import { cn } from '@/lib/utils'

export const SPOTIFY_ICON_SIZE_PX = 21
export const SPOTIFY_FULL_LOGO_WIDTH_PX = 72

type SpotifyBrandProps = Readonly<{
  className?: string
  alt?: string
}>

export function SpotifyIcon({
  className,
  alt = '',
  surface = 'dark',
}: SpotifyBrandProps & Readonly<{ surface?: 'dark' | 'light' }>) {
  return (
    <img
      src={surface === 'light' ? spotifyIconOnLightUrl : spotifyIconUrl}
      alt={alt}
      width={SPOTIFY_ICON_SIZE_PX}
      height={SPOTIFY_ICON_SIZE_PX}
      data-surface={surface}
      className={cn('spotify-art size-[21px] shrink-0 object-contain', className)}
    />
  )
}

export function SpotifyLogo({ className, alt = 'Spotify' }: SpotifyBrandProps) {
  return (
    <img
      src={spotifyFullLogoUrl}
      alt={alt}
      width={SPOTIFY_FULL_LOGO_WIDTH_PX}
      data-surface="dark"
      className={cn('spotify-art h-auto w-[72px] shrink-0', className)}
    />
  )
}
