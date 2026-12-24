import type { ReactNode } from 'react'
import type { TrackDto } from '@melofuse/contracts'
import { TrackTitle } from '@/components/brand/explicit-badge'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import { PLAIN_INK, type SongInk } from '@/components/playlist/song-ink'
import { TrackSheet, trackRowClass } from '@/components/playlist/track-sheet'
import { useTrackSheet } from '@/hooks/use-track-sheet'
import { useT } from '@/i18n/use-t'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { cn, formatCreditedArtists, formatDuration } from '@/lib/utils'

export function GeneratedTrackList({
  tracks,
  sideB = null,
  label,
  header,
  songInk = PLAIN_INK,
  accessory,
  rowAction,
}: Readonly<{
  tracks: TrackDto[]
  sideB?: TrackDto | null
  label?: string
  header?: ReactNode
  songInk?: SongInk
  accessory?: (track: TrackDto, position: number) => ReactNode
  rowAction?: TrackRowAction
}>) {
  const t = useT()
  const sheet = useTrackSheet(tracks, sideB)

  if (tracks.length === 0) {
    return null
  }

  return (
    <TrackSheet
      sheet={sheet}
      header={header}
      label={label ?? t('guestResult.trackList')}
      renderRow={({ key, track, number, className }) => (
        <li
          key={key}
          style={songInk(track)}
          className={cn(trackRowClass, 'gap-3 px-3 py-2 hover:bg-hover', className)}
        >
          <span className="type-digits w-6 shrink-0 text-right text-[1.0625rem] text-(--song-ink,var(--color-ink-secondary))">
            {number}
          </span>
          <div className="min-w-0 flex-1">
            <TrackTitle
              name={track.name}
              explicit={track.explicit}
              href={trackSpotifyUrl(track)}
              linkLabel={t('guestResult.openTrackInSpotify', {
                track: track.name,
                artists: formatCreditedArtists(track),
              })}
              className="type-control font-medium text-ink"
            />
            <p
              className="truncate text-support text-ink-secondary"
              title={formatCreditedArtists(track)}
            >
              {formatCreditedArtists(track)}
              {track.albumName ? ` · ${track.albumName}` : ''}
            </p>
          </div>
          {accessory ? accessory(track, number) : null}
          <span
            className={cn(
              'shrink-0 text-support tabular-nums text-ink-secondary',
              (accessory || rowAction) && 'max-sm:hidden',
            )}
          >
            {formatDuration(track.durationMs)}
          </span>
          {rowAction?.(track)}
        </li>
      )}
    />
  )
}
