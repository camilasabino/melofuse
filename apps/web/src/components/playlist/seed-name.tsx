import { ExplicitBadge } from '@/components/brand/explicit-badge'
import { Handwritten } from '@/components/brand/handwritten'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { toSpotifyUrl } from '@/lib/utils'

export function SeedName({ seed }: Readonly<{ seed: BoardSeed }>) {
  const url = toSpotifyUrl(seed.href)

  return (
    <>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={seed.linkLabel}
          className="seed-link"
        >
          <Handwritten>{seed.name}</Handwritten>
        </a>
      ) : (
        <Handwritten>{seed.name}</Handwritten>
      )}
      {seed.explicit ? (
        <span className="ml-1.5 inline-flex align-middle font-sans">
          <ExplicitBadge explicit />
        </span>
      ) : null}
    </>
  )
}
