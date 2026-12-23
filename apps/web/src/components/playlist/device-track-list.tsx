import { useState } from 'react'
import { Music2 } from 'lucide-react'
import type { TrackDto } from '@melofuse/contracts'
import { TrackTitle } from '@/components/brand/explicit-badge'
import { SpotifyArtwork } from '@/components/brand/spotify-artwork'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import { TrackSpotifyLink } from '@/components/playlist/generated-track-list'
import { TrackListToggle } from '@/components/playlist/track-list-disclosure'
import { occurrenceKeys } from '@/components/playlist/track-curation'
import { panelVariants } from '@/components/ui/panel-styles'
import { Spinner } from '@/components/ui/spinner'
import type { useTrackListDisclosure } from '@/hooks/use-track-list-disclosure'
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
        className="flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-raised text-ink-muted lg:rounded-[8px]"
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
  listId,
  disclosure,
  total,
  sendingUri,
  sentFromUri,
  disabled,
  onPlayTrack,
  rowAction,
}: Readonly<{
  listId: string
  disclosure: ReturnType<typeof useTrackListDisclosure<TrackDto>>
  total: number
  sendingUri: string | null
  sentFromUri: string | null
  disabled: boolean
  onPlayTrack: (track: TrackDto) => void
  rowAction?: TrackRowAction
}>) {
  const t = useT()
  const keys = occurrenceKeys(disclosure.visible)

  return (
    <div className={panelVariants({ material: 'card', className: 'overflow-hidden' })}>
      <ol id={listId}>
        {disclosure.visible.map((track, trackIndex) => {
          const isSentFrom = sentFromUri === track.uri

          return (
            <li
              key={keys[trackIndex]}
              className={cn(
                'flex items-center border-b border-row-line last:border-b-0',
                isSentFrom && 'bg-accent-soft',
              )}
            >
              <button
                type="button"
                onClick={() => onPlayTrack(track)}
                disabled={disabled}
                className={cn(
                  'group flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left transition-colors hover:bg-hover sm:gap-3 sm:px-3',
                  focusRing,
                )}
              >
                <span className="sr-only">{t('preview.rowPlay')} </span>
                <span
                  className={cn(
                    'flex w-6 shrink-0 items-center justify-end text-fine tabular-nums text-ink-muted',
                    dimmedWhenDisabled,
                  )}
                >
                  {sendingUri === track.uri ? (
                    <Spinner size="sm" className="text-current" />
                  ) : (
                    trackIndex + 1
                  )}
                </span>
                <DeviceTrackArtwork src={track.albumImageUrl} />
                <span className={cn('min-w-0 flex-1', dimmedWhenDisabled)}>
                  <TrackTitle
                    name={track.name}
                    explicit={track.explicit}
                    className="text-support text-ink"
                  />
                  <span
                    className="block truncate text-fine text-ink-muted"
                    title={formatCreditedArtists(track)}
                  >
                    {formatCreditedArtists(track)}
                    {track.albumName ? ` · ${track.albumName}` : ''}
                  </span>
                  {isSentFrom ? (
                    <span className="block text-fine text-accent-fg">
                      {t('preview.sentFrom')}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    'shrink-0 text-fine tabular-nums text-ink-muted',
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
        })}
      </ol>
      {disclosure.collapsible ? (
        <TrackListToggle
          expanded={disclosure.expanded}
          total={total}
          controls={listId}
          onToggle={disclosure.toggle}
        />
      ) : null}
    </div>
  )
}
