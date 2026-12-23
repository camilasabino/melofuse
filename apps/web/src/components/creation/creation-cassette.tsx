import type { ReactNode } from 'react'
import { Cassette } from '@/components/brand/cassette'
import { Handwritten } from '@/components/brand/handwritten'
import type { CreationMethodId } from '@/lib/creation-methods'

const RIGHT_REEL_SHARE: Readonly<Record<CreationMethodId, number>> = {
  mix: 0.5,
  discover: 0.3,
  ai: 0.12,
}

export function CreationCassette({
  id,
  children,
}: Readonly<{ id: CreationMethodId; children: string }>): ReactNode {
  return (
    <span className="block overflow-hidden rounded-panel max-sm:aspect-[1000/380]">
      <Cassette
        label={id}
        rightReelShare={RIGHT_REEL_SHARE[id]}
        className="block transition-transform duration-150 ease-[steps(4)] motion-safe:group-hover:scale-[1.02]"
      >
        <Handwritten className="block text-[length:13cqi] leading-none">{children}</Handwritten>
      </Cassette>
    </span>
  )
}
