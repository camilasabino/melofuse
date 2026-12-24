import type { ReactNode } from 'react'
import { Cassette } from '@/components/brand/cassette'
import { Handwritten } from '@/components/brand/handwritten'
import type { CreationMethodId } from '@/lib/creation-methods'
import { cn } from '@/lib/utils'

const RIGHT_REEL_SHARE: Readonly<Record<CreationMethodId, number>> = {
  mix: 0.5,
  discover: 0.3,
  ai: 0.12,
}

export function CreationCassette({
  id,
  className,
  children,
}: Readonly<{ id: CreationMethodId; className?: string; children: string }>): ReactNode {
  return (
    <span className={cn('block overflow-hidden rounded-panel', className)}>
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
