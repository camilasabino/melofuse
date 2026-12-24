import { cn } from '@/lib/utils'

type SpotifyArtworkProps = Readonly<{
  src: string
  className?: string
  loading?: 'lazy' | 'eager'
  onError?: () => void
}>

export function SpotifyArtwork({
  src,
  className,
  loading,
  onError,
}: SpotifyArtworkProps) {
  return (
    <img
      src={src}
      alt=""
      loading={loading}
      onError={onError}
      className={cn(
        'aspect-square shrink-0 rounded-[4px] object-contain lg:rounded-[8px]',
        className,
      )}
    />
  )
}
