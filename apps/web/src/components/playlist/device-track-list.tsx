import { useState, type ReactNode } from 'react'
import { Music2 } from 'lucide-react'
import type { TrackDto } from '@melofuse/contracts'
import { TrackTitle } from '@/components/brand/explicit-badge'
import { SpotifyArtwork } from '@/components/brand/spotify-artwork'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import { PLAIN_INK, type SongInk } from '@/components/playlist/song-ink'
import { TrackSheet, trackRowClass } from '@/components/playlist/track-sheet'
import { TrackSpotifyLink } from '@/components/playlist/track-spotify-link'
import { Spinner } from '@/components/ui/spinner'
import type { TrackSheetState } from '@/hooks/use-track-sheet'
import { useT } from '@/i18n/use-t'
import {
  cn,
  focusRing,
  formatCreditedArtists,
  formatDuration,
} from '@/lib/utils'

// Disabled rows dim their text only: Spotify artwork must stay unmodified.
const dimmedWhenDisabled = 'group-disabled:opacity-50'

function DeviceTrackArtwork({ src }: Readonly<{ src?: string | null }>) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || src === failedSrc) {
    return (
      <span
        aria-hidden
        data-artwork-placeholder=""
        className="flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-raised text-ink-secondary lg:rounded-[8px]"
      >
        <Music2 className="size-4" />
      </span>
    )
  }
  return (
    <SpotifyArtwork
      src={src}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className="size-10"
    />
  )
}

export function DeviceTrackList({
  sheet,
  header,
  songInk = PLAIN_INK,
  sendingUri,
  sentFromUri,
  disabled,
  onPlayTrack,
  rowAction,
}: Readonly<{
  sheet: TrackSheetState
  header?: ReactNode
  songInk?: SongInk
  sendingUri: string | null
  sentFromUri: string | null
  disabled: boolean
  onPlayTrack: (track: TrackDto) => void
  rowAction?: TrackRowAction
}>) {
  const t = useT()

  return (
    <TrackSheet
      sheet={sheet}
      header={header}
      renderRow={({ key, track, number, className }) => {
        const isSentFrom = sentFromUri === track.uri

        return (
          <li
            key={key}
            style={songInk(track)}
            className={cn(trackRowClass, isSentFrom && 'bg-accent-soft', className)}
          >
            <button
              type="button"
              onClick={() => onPlayTrack(track)}
              disabled={disabled}
              className={cn(
                'group flex min-w-0 flex-1 items-center gap-2 py-2 pl-3 pr-2 text-left transition-colors sm:gap-3',
                !isSentFrom && 'hover:bg-hover',
                focusRing,
              )}
            >
              <span className="sr-only">{t('preview.rowPlay')} </span>
              <span
                className={cn(
                  'type-digits flex w-6 shrink-0 items-center justify-end text-[1.0625rem] text-(--song-ink,var(--color-ink-secondary))',
                  dimmedWhenDisabled,
                )}
              >
                {sendingUri === track.uri ? (
                  <Spinner size="sm" className="text-current" />
                ) : (
                  number
                )}
              </span>
              <DeviceTrackArtwork src={track.albumImageUrl} />
              <span className={cn('min-w-0 flex-1', dimmedWhenDisabled)}>
                <TrackTitle
                  name={track.name}
                  explicit={track.explicit}
                  className="type-control font-medium text-ink"
                />
                <span
                  className="block truncate text-support text-ink-secondary"
                  title={formatCreditedArtists(track)}
                >
                  {formatCreditedArtists(track)}
                  {track.albumName ? ` · ${track.albumName}` : ''}
                </span>
                {isSentFrom ? (
                  <span className="block text-fine font-medium text-link">
                    {t('preview.sentFrom')}
                  </span>
                ) : null}
              </span>
              <span
                className={cn(
                  'shrink-0 text-support tabular-nums text-ink-secondary',
                  dimmedWhenDisabled,
                  rowAction && 'max-sm:hidden',
                )}
              >
                {formatDuration(track.durationMs)}
              </span>
            </button>
            <TrackSpotifyLink track={track} />
            {rowAction?.(track)}
          </li>
        )
      }}
    />
  )
}
