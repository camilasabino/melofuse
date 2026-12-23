import { Pause, Play } from 'lucide-react'
import type { TrackDto } from '@melofuse/contracts'
import { TrackTitle } from '@/components/brand/explicit-badge'
import type { TrackRowAction } from '@/components/playlist/curated-tracks'
import { TrackSpotifyLink } from '@/components/playlist/generated-track-list'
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
            'w-0.5 origin-bottom animate-equalizer rounded-full bg-current motion-reduce:animate-none',
            bar,
          )}
        />
      ))}
    </span>
  )
}

function RowMarker({
  number,
  phase,
}: Readonly<{ number: number; phase: PlaybackPhase | null }>) {
  switch (phase) {
    case 'starting':
      return <Spinner size="sm" className="text-current" />
    case 'playing':
      return <PlayingBars />
    case 'paused':
      return <Pause className="size-3.5 fill-current" />
    case 'blocked':
      return <Play className="size-3.5 fill-current" />
    default:
      return number
  }
}

export function PlayerTrackRow({
  track,
  number,
  phase,
  onPress,
  rowAction,
}: Readonly<{
  track: TrackDto
  number: number
  phase: PlaybackPhase | null
  onPress: () => void
  rowAction?: TrackRowAction
}>) {
  const t = useT()
  const selected = phase !== null

  return (
    <li
      className={cn('flex items-center gap-1', selected && 'bg-accent-soft')}
    >
      <button
        type="button"
        onClick={onPress}
        aria-current={selected ? 'true' : undefined}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left transition-colors',
          focusRing,
          !selected && 'hover:bg-hover',
        )}
      >
        <span className="sr-only">
          {t(phase === 'playing' ? 'preview.rowPause' : 'preview.rowPlay')}{' '}
        </span>
        <span
          className={cn(
            'flex w-6 shrink-0 items-center justify-end text-fine tabular-nums',
            selected ? 'text-accent-fg' : 'text-ink-muted',
          )}
        >
          <RowMarker number={number} phase={phase} />
        </span>
        <span className="min-w-0 flex-1">
          <TrackTitle
            name={track.name}
            explicit={track.explicit}
            className={cn('text-support', selected ? 'text-accent-fg' : 'text-ink')}
          />
          <span
            className="block truncate text-fine text-ink-muted"
            title={formatCreditedArtists(track)}
          >
            {formatCreditedArtists(track)}
            {track.albumName ? ` · ${track.albumName}` : ''}
          </span>
        </span>
        <span
          className={cn(
            'shrink-0 text-fine tabular-nums text-ink-muted',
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
