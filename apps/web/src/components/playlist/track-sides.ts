import type { TrackDto } from '@melofuse/contracts'
import type { CuratedTrack } from '@/components/playlist/track-curation'

export const MIN_SONGS_FOR_SIDES = 8

export type SideId = 'a' | 'b'

export type TrackSide = Readonly<{
  id: SideId
  tracks: readonly TrackDto[]
  firstNumber: number
}>

// The cut uses the generated positions, so removing a song never moves another one to the other side.
export function firstOfSideB(
  generatedCount: number,
  kept: readonly CuratedTrack[],
): TrackDto | null {
  if (generatedCount < MIN_SONGS_FOR_SIDES) {
    return null
  }
  const lastOfSideA = Math.ceil(generatedCount / 2)
  const index = kept.findIndex(({ occurrence }) => occurrence.position > lastOfSideA)
  return index > 0 ? kept[index].track : null
}

export function trackSides(
  tracks: readonly TrackDto[],
  sideB: TrackDto | null,
): readonly [TrackSide, TrackSide] | null {
  const cut = sideB ? tracks.indexOf(sideB) : -1
  if (cut <= 0) {
    return null
  }
  return [
    { id: 'a', tracks: tracks.slice(0, cut), firstNumber: 1 },
    { id: 'b', tracks: tracks.slice(cut), firstNumber: cut + 1 },
  ]
}
