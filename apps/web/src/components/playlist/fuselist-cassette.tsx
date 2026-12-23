import type { ReactNode } from 'react'
import type { TrackDto } from '@melofuse/contracts'
import { Cassette, type CassetteLabel } from '@/components/brand/cassette'
import { Handwritten } from '@/components/brand/handwritten'
import { useListeningPosition } from '@/hooks/use-listening-position'
import { cn } from '@/lib/utils'

const SHORT_TITLE_LENGTH = 16
const MEDIUM_TITLE_LENGTH = 40

function titleSizeClass(title: string): string {
  if (title.length <= SHORT_TITLE_LENGTH) {
    return 'text-[length:12cqi]'
  }
  return title.length <= MEDIUM_TITLE_LENGTH
    ? 'text-[length:8.6cqi]'
    : 'text-[length:6.4cqi]'
}

export function CassetteTitle({ children }: Readonly<{ children: string }>) {
  return (
    <span
      title={children}
      className={cn(
        'line-clamp-3 break-words text-print',
        titleSizeClass(children),
        'leading-none',
      )}
    >
      <Handwritten>{children}</Handwritten>
    </span>
  )
}

export function FuselistCassette({
  label,
  tracks,
  resultKey,
  children,
}: Readonly<{
  label: CassetteLabel
  tracks: readonly TrackDto[]
  resultKey?: string
  children: ReactNode
}>) {
  const { position } = useListeningPosition(resultKey)
  const heard = tracks.findIndex((track) => track.id === position.trackId)
  const rightReelShare = tracks.length > 1 ? Math.max(heard, 0) / (tracks.length - 1) : 0

  return (
    <div className="overflow-hidden rounded-panel @max-[40rem]/stage:aspect-[1000/404]">
      <Cassette label={label} rightReelShare={rightReelShare} turning={position.playing}>
        {children}
      </Cassette>
    </div>
  )
}
