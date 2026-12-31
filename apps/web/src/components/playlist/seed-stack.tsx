import { useState, type ReactNode } from 'react'
import { SpotifyArtwork } from '@/components/brand/spotify-artwork'
import { cn } from '@/lib/utils'

export type StackSeed = Readonly<{
  id: string
  name: string
  imageUrl?: string | null
  artwork?: 'album' | 'genre'
  icon?: ReactNode
}>

type SeedStackProps = Readonly<{
  seeds: readonly StackSeed[]
  label: string
  size?: number
  max?: number
  className?: string
}>

const tileClass =
  'relative flex shrink-0 items-center justify-center overflow-hidden rounded-art bg-selected-strong text-ink'

export function SeedStack({ seeds, label, size = 40, max = 5, className }: SeedStackProps) {
  const visible = seeds.slice(0, max)
  const overflow = seeds.length - visible.length

  return (
    <div
      role="img"
      aria-label={label}
      className={cn('inline-flex shrink-0 items-center gap-1', className)}
    >
      {visible.map((seed) => (
        <SeedTile key={seed.id} seed={seed} size={size} />
      ))}
      {overflow > 0 ? (
        <span
          aria-hidden
          className={cn(tileClass, 'type-digits')}
          style={{ width: size, height: size, fontSize: size * 0.32 }}
        >
          +{overflow}
        </span>
      ) : null}
    </div>
  )
}

function SeedTile({ seed, size }: Readonly<{ seed: StackSeed; size: number }>) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const imageUrl = seed.imageUrl && seed.imageUrl !== failedUrl ? seed.imageUrl : null

  return (
    <span
      aria-hidden
      // A die-cut sticker is its own shape: any box or clipping would cut its paper edge.
      className={seed.artwork === 'genre' ? 'flex shrink-0' : tileClass}
      style={{ width: size, height: size }}
    >
      <SeedVisual
        seed={seed}
        imageUrl={imageUrl}
        initialSize={size * 0.4}
        onError={() => setFailedUrl(imageUrl)}
      />
    </span>
  )
}

function SeedVisual({
  seed,
  imageUrl,
  initialSize,
  onError,
}: Readonly<{
  seed: StackSeed
  imageUrl: string | null
  initialSize: number
  onError: () => void
}>) {
  if (imageUrl) {
    return (
      <SpotifyArtwork
        src={imageUrl}
        loading="lazy"
        onError={onError}
        className="size-full lg:rounded-art"
      />
    )
  }
  if (seed.icon) {
    return seed.icon
  }
  return (
    <span className="font-semibold" style={{ fontSize: initialSize }}>
      {seed.name.trim().slice(0, 1).toUpperCase()}
    </span>
  )
}
