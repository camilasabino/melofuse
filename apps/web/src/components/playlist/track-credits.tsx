import type { TrackDto } from '@melofuse/contracts'
import { cn, formatCreditedArtists, formatDuration } from '@/lib/utils'

// Below the widest sheet, long credits wrap instead of being cut.
const wrapOnNarrowSheet =
  '@max-[58rem]/sheet:whitespace-normal @max-[58rem]/sheet:break-words'

export function TrackCredits({
  track,
  className,
}: Readonly<{ track: TrackDto; className?: string }>) {
  const artists = formatCreditedArtists(track)
  // Generated content, so the duration is not in the document twice.
  const duration = (
    <span
      data-duration={`· ${formatDuration(track.durationMs)}`}
      className="side-column-narrow:after:whitespace-nowrap side-column-narrow:after:content-[attr(data-duration)]"
    />
  )

  return (
    <span
      className={cn(
        'block truncate text-support text-ink-secondary',
        wrapOnNarrowSheet,
        className,
      )}
      title={artists}
    >
      {artists}
      {track.albumName ? (
        <>
          <span className="side-column-narrow:hidden"> · </span>
          <span className="side-column-narrow:block">
            {track.albumName} {duration}
          </span>
        </>
      ) : (
        <> {duration}</>
      )}
    </span>
  )
}
