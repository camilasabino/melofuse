import { useState } from 'react'
import { ExplicitBadge } from '@/components/brand/explicit-badge'
import { SpotifyArtwork } from '@/components/brand/spotify-artwork'
import { cn, focusRing, toSpotifyUrl } from '@/lib/utils'

export function SeedArtwork({
  imageUrl,
  title,
  rounded,
  className,
  initialClassName,
}: Readonly<{
  imageUrl?: string | null
  title: string
  rounded: boolean
  className: string
  initialClassName: string
}>) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  if (imageUrl && imageUrl !== failedUrl) {
    return (
      <SpotifyArtwork
        src={imageUrl}
        shape={rounded ? 'circle' : 'square'}
        className={className}
        onError={() => setFailedUrl(imageUrl)}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center bg-selected-strong font-display font-semibold text-ink-secondary',
        rounded ? 'rounded-full' : 'rounded-art',
        className,
        initialClassName,
      )}
    >
      {title.trim().slice(0, 1).toUpperCase()}
    </span>
  )
}

export function SeedTitle({
  name,
  explicit,
  href,
  linkLabel,
  className,
}: Readonly<{
  name: string
  explicit?: boolean
  href?: string | null
  linkLabel?: string
  className?: string
}>) {
  const url = toSpotifyUrl(href)
  return (
    <span className={cn('block min-w-0 break-words', className)}>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={linkLabel}
          className={cn(
            'rounded-sm underline-offset-4 hover:underline',
            focusRing,
          )}
        >
          {name}
        </a>
      ) : (
        name
      )}
      {explicit ? (
        <>
          {' '}
          <span className="inline-flex align-middle font-sans">
            <ExplicitBadge explicit />
          </span>
        </>
      ) : null}
    </span>
  )
}
