import type { TrackDto } from '@melofuse/contracts'
import { trackSides, type SideId } from '@/components/playlist/track-sides'
import {
  useListeningPosition,
  type ListeningMemory,
} from '@/hooks/use-listening-position'

export const TRACK_PREVIEW_LIMIT = 10

export type TrackSheetState = ReturnType<typeof useTrackSheet>

export function useTrackSheet(
  tracks: readonly TrackDto[],
  sideB: TrackDto | null = null,
  memory?: ListeningMemory,
) {
  const own = useListeningPosition()
  const { position, remember } = memory ?? own
  const sides = trackSides(tracks, sideB)

  function sideAt(index: number): SideId {
    return sides && index + 1 >= sides[1].firstNumber ? 'b' : 'a'
  }

  function rowWithinSide(index: number): number {
    return sideAt(index) === 'b' && sides ? index + 1 - sides[1].firstNumber : index
  }

  return {
    tracks,
    sides,
    expanded: position.expanded,
    shownSide: position.side,
    toggle: () => remember({ expanded: !position.expanded }),
    showSide: (side: SideId) => remember({ side }),
    reveal: (index: number) => {
      if (rowWithinSide(index) >= TRACK_PREVIEW_LIMIT) {
        remember({ expanded: true })
      }
    },
    follow: (from: number, to: number) => {
      if (sides && from >= 0 && position.side === sideAt(from) && position.side !== sideAt(to)) {
        remember({ side: sideAt(to) })
      }
    },
  }
}
