import type { CSSProperties } from 'react'
import { genreArt, type ArtPart } from '@/components/genres/art/genre-art'
import { resolveGenreFamily } from '@/components/genres/genre-families'
import { cn } from '@/lib/utils'

type GenreIconProps = Readonly<{
  name: string
  ink: string
  className?: string
}>

const outline = (parts: readonly ArtPart[], detail: boolean) =>
  parts
    .filter((part) => part.detail === detail)
    .map((part) => part.d)
    .join('')

export function GenreIcon({ name, ink, className }: GenreIconProps) {
  const family = resolveGenreFamily(name)
  const parts = genreArt(family)

  return (
    <span
      aria-hidden
      data-family={family}
      className={cn('genre-sticker', className)}
      style={{ '--sticker-ink': ink } as CSSProperties}
    >
      <svg viewBox="0 0 48 48">
        <path className="sticker-edge" d={outline(parts, false)} />
        <path className="sticker-edge" d={outline(parts, true)} />
        {parts.map((part, index) => (
          <path key={index} className={`sticker-${part.role}`} d={part.d} />
        ))}
      </svg>
    </span>
  )
}
