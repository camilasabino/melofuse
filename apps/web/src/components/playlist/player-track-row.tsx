import { Play } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { TrackDto } from '@melofuse/contracts'
import { TrackTitle } from '@/components/brand/explicit-badge'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import { TrackSpotifyLink } from '@/components/playlist/track-spotify-link'
import { trackRowClass } from '@/components/playlist/track-sheet'
import { Spinner } from '@/components/ui/spinner'
import { useT } from '@/i18n/use-t'
import type { PlaybackPhase } from '@/lib/embed-playback'
import {
  cn,
  focusRing,
  formatCreditedArtists,
  formatDuration,
} from '@/lib/utils'

const EQUALIZER_BARS = [
  'h-2 [animation-delay:-0.6s]',
  'h-3 [animation-delay:-0.3s]',
  'h-1.5',
]

function PlayingBars() {
  return (
    <span className="flex h-3 items-end gap-0.5">
      {EQUALIZER_BARS.map((bar) => (
        <span
          key={bar}
          className={cn(
            'w-0.5 origin-bottom animate-equalizer bg-current motion-reduce:animate-none',
            bar,
          )}
        />
      ))}
    </span>
  )
}

function RowMarker({ phase }: Readonly<{ phase: PlaybackPhase | null }>) {
  switch (phase) {
    case 'starting':
      return <Spinner size="sm" className="text-current" />
    case 'playing':
      return <PlayingBars />
    case 'cued':
    case 'paused':
    case 'blocked':
    case 'ended':
      return <Play aria-hidden className="size-3.5 fill-current" />
    case null:
      return null
  }
}

export function PlayerTrackRow({
  track,
  number,
  phase,
  onPress,
  rowAction,
  style,
  className,
}: Readonly<{
  track: TrackDto
  number: number
  phase: PlaybackPhase | null
  onPress: () => void
  rowAction?: TrackRowAction
  style?: CSSProperties
  className?: string
}>) {
  const t = useT()
  const selected = phase !== null
  const started = selected && phase !== 'cued' && phase !== 'ended'

  return (
    <li
      style={style}
      className={cn(trackRowClass, selected && 'bg-selected', className)}
    >
      <button
        type="button"
        onClick={onPress}
        aria-current={selected ? 'true' : undefined}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left transition-colors',
          focusRing,
          !selected && 'hover:bg-hover',
        )}
      >
        <span className="sr-only">
          {t(phase === 'playing' ? 'preview.rowPause' : 'preview.rowPlay')}{' '}
        </span>
        <span
          className={cn(
            'type-digits flex w-6 shrink-0 items-center justify-end text-[1.0625rem]',
            selected
              ? 'text-(--song-ink,var(--color-seed-2))'
              : 'text-(--song-ink,var(--color-ink-secondary))',
          )}
        >
          <span className={cn(selected && 'sr-only')}>{number}</span>
          <RowMarker phase={phase} />
        </span>
        <span className="min-w-0 flex-1">
          <TrackTitle
            name={track.name}
            explicit={track.explicit}
            className={cn('type-control font-medium text-ink', started && 'highlight')}
          />
          <span
            className="block truncate text-support text-ink-secondary"
            title={formatCreditedArtists(track)}
          >
            {formatCreditedArtists(track)}
            {track.albumName ? ` · ${track.albumName}` : ''}
          </span>
        </span>
        <span
          className={cn(
            'shrink-0 text-support tabular-nums text-ink-secondary',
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
}
