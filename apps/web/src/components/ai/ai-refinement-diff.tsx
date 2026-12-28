import type { ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  Equal,
  Minus,
  Pin,
  Plus,
  Replace,
  type LucideIcon,
} from 'lucide-react'
import type { AiRefinementDiffDto, PlaylistKind, TrackDto } from '@melofuse/contracts'
import { TrackTitle } from '@/components/brand/explicit-badge'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { useT } from '@/i18n/use-t'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { cn, focusRing, formatCreditedArtists, formatListeningTime } from '@/lib/utils'
import { AiRefinementBadge } from './ai-refinement-badge'
import { intentChangeView, type IntentChangeView } from './ai-refinement-copy'
import { changesSongs } from './ai-refinement-effect'

type AiRefinementDiffProps = Readonly<{
  diff: AiRefinementDiffDto
  currentTracks: readonly TrackDto[]
  proposedTracks: readonly TrackDto[]
  isMoodNotApplied: boolean
  kind: PlaylistKind
}>

function tracksById(tracks: readonly TrackDto[]): Map<string, TrackDto> {
  return new Map(tracks.map((track) => [track.id, track]))
}

function durationLabel(durationMs: number): string {
  return durationMs > 0 ? formatListeningTime(durationMs) : '—'
}

export function AiRefinementDiff({
  diff,
  currentTracks,
  proposedTracks,
  isMoodNotApplied,
  kind,
}: AiRefinementDiffProps) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const intentChanges = diff.intent.map((change) => {
    const view = intentChangeView(change, t, genreLabel, kind)
    return change.field === 'mood' && change.to !== null && isMoodNotApplied && view.type === 'value'
      ? { ...view, to: `${view.to} · ${t('ai.moodNotApplied.title')}` }
      : view
  })
  const { tracks } = diff
  const current = tracksById(currentTracks)
  const proposed = tracksById(proposedTracks)
  const stats = [
    { key: 'added', icon: Plus, label: t('ai.refine.diff.added'), value: tracks.added.length },
    { key: 'removed', icon: Minus, label: t('ai.refine.diff.removed'), value: tracks.removed.length },
    { key: 'replaced', icon: Replace, label: t('ai.refine.diff.replacements'), value: tracks.replacedCount },
    { key: 'moved', icon: ArrowUpDown, label: t('ai.refine.diff.moved'), value: tracks.moved.length },
    { key: 'retained', icon: Equal, label: t('ai.refine.diff.retained'), value: tracks.retainedCount },
    { key: 'kept', icon: Pin, label: t('ai.refine.diff.kept'), value: diff.preservedPositions.length },
  ].filter((stat) => stat.value > 0)
  const songsChange = changesSongs(tracks)

  return (
    <div className="space-y-4">
      {intentChanges.length > 0 ? (
        <div className="space-y-2">
          <h4 className="type-label text-ink">{t('ai.refine.diff.settings')}</h4>
          <dl className="grid gap-3 sm:grid-cols-2">
            {intentChanges.map((change) => (
              <IntentChange key={change.key} change={change} />
            ))}
          </dl>
        </div>
      ) : null}

      {songsChange ? (
        <div className="space-y-2">
          <h4 className="type-label text-ink">{t('ai.refine.diff.tracks')}</h4>
          <dl className="grid grid-cols-2 gap-3">
            <ValueChange
              label={t('ai.refine.diff.songCount')}
              from={String(tracks.before.trackCount)}
              to={String(tracks.after.trackCount)}
            />
            <ValueChange
              label={t('ai.refine.diff.length')}
              from={durationLabel(tracks.before.durationMs)}
              to={durationLabel(tracks.after.durationMs)}
            />
          </dl>
          <StatList stats={stats} />
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-support text-ink-secondary">{t('ai.refine.diff.noSongChanges')}</p>
          <StatList stats={stats.filter((stat) => stat.key === 'kept')} />
        </div>
      )}

      {songsChange ? (
        <details className="group rounded-control bg-pit">
          <summary
            className={cn(
              'flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control px-3 type-control font-medium text-ink hover:bg-hover [&::-webkit-details-marker]:hidden',
              focusRing,
            )}
          >
            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 text-ink-secondary transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
            {t('ai.refine.diff.details')}
          </summary>
          <div className="space-y-3 border-t border-divider px-3 py-3">
            <TrackChanges
              title={t('ai.refine.diff.added')}
              items={tracks.added.map((item) => ({
                key: `added-${item.trackId}`,
                position: item.position,
                track: proposed.get(item.trackId),
                badge: (
                  <AiRefinementBadge tone="added" icon={<Plus aria-hidden className="size-3" />}>
                    {t('ai.refine.badge.added')}
                  </AiRefinementBadge>
                ),
              }))}
            />
            <TrackChanges
              title={t('ai.refine.diff.removed')}
              linked
              items={tracks.removed.map((item) => ({
                key: `removed-${item.trackId}`,
                position: item.position,
                track: current.get(item.trackId),
                badge: (
                  <AiRefinementBadge tone="removed" icon={<Minus aria-hidden className="size-3" />}>
                    {t('ai.refine.badge.removed')}
                  </AiRefinementBadge>
                ),
              }))}
            />
            <TrackChanges
              title={t('ai.refine.diff.moved')}
              items={tracks.moved.map((item) => ({
                key: `moved-${item.trackId}`,
                position: item.to,
                track: proposed.get(item.trackId),
                badge: (
                  <AiRefinementBadge
                    tone="moved"
                    icon={<ArrowUpDown aria-hidden className="size-3" />}
                    label={t('ai.refine.diff.movedFrom', { from: item.from, to: item.to })}
                  >
                    {item.from} → {item.to}
                  </AiRefinementBadge>
                ),
              }))}
            />
          </div>
        </details>
      ) : null}
    </div>
  )
}

type DiffStat = Readonly<{ key: string; icon: LucideIcon; label: string; value: number }>

function StatList({ stats }: Readonly<{ stats: readonly DiffStat[] }>) {
  if (stats.length === 0) {
    return null
  }
  return (
    <dl className="flex flex-wrap gap-2">
      {stats.map(({ key, icon: Icon, label, value }) => (
        <div
          key={key}
          className="flex items-center gap-1.5 rounded-control bg-pit px-3 py-1.5"
        >
          <Icon
            aria-hidden
            className={cn('size-4 shrink-0 text-ink-secondary', key === 'removed' && 'text-danger')}
          />
          <dt className="type-control text-ink-secondary">{label}</dt>
          <dd className="type-digits text-[1.0625rem] text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function IntentChange({ change }: Readonly<{ change: IntentChangeView }>) {
  const t = useT()

  if (change.type === 'value') {
    return <ValueChange label={change.label} from={change.from} to={change.to} />
  }
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-fine text-ink-secondary">{change.label}</dt>
      <dd className="space-y-0.5 break-words text-support text-ink">
        {change.added.length > 0 ? (
          <p className="flex items-start gap-1.5">
            <Plus aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ink" />
            {t('ai.refine.diff.addedItems', { items: change.added.join(', ') })}
          </p>
        ) : null}
        {change.removed.length > 0 ? (
          <p className="flex items-start gap-1.5">
            <Minus aria-hidden className="mt-0.5 size-3.5 shrink-0 text-danger" />
            {t('ai.refine.diff.removedItems', { items: change.removed.join(', ') })}
          </p>
        ) : null}
      </dd>
    </div>
  )
}

function ValueChange({ label, from, to }: Readonly<{ label: string; from: string; to: string }>) {
  const t = useT()

  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-fine text-ink-secondary">{label}</dt>
      <dd className="flex flex-wrap items-center gap-x-1.5 break-words text-support text-ink">
        <span className="text-ink-secondary">{from}</span>
        <ArrowRight aria-hidden className="size-3.5 shrink-0 text-ink-secondary" />
        <span className="sr-only">{t('ai.refine.diff.to')}</span>
        <span className="font-medium">{to}</span>
      </dd>
    </div>
  )
}

type TrackChangeItem = Readonly<{
  key: string
  position: number
  track: TrackDto | undefined
  badge: ReactNode
}>

function TrackChanges({
  title,
  items,
  linked = false,
}: Readonly<{ title: string; items: TrackChangeItem[]; linked?: boolean }>) {
  const t = useT()

  if (items.length === 0) {
    return null
  }
  return (
    <div className="space-y-1.5">
      <h5 className="text-fine font-medium text-ink-secondary">{title}</h5>
      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item.key} className="flex min-w-0 items-center gap-2 text-support">
            <span className="w-6 shrink-0 text-right text-fine tabular-nums text-ink-secondary">
              {item.position}
            </span>
            <span className="min-w-0 flex-1">
              {item.track ? (
                <TrackTitle
                  name={item.track.name}
                  explicit={item.track.explicit}
                  href={linked ? trackSpotifyUrl(item.track) : null}
                  linkLabel={t('guestResult.openTrackInSpotify', {
                    track: item.track.name,
                    artists: formatCreditedArtists(item.track),
                  })}
                  className={cn('text-ink', linked && 'line-through decoration-danger')}
                />
              ) : (
                <span className="block truncate text-ink">—</span>
              )}
              {item.track ? (
                <span
                  className="block break-words text-fine text-ink-secondary"
                  title={formatCreditedArtists(item.track)}
                >
                  {formatCreditedArtists(item.track)}
                </span>
              ) : null}
            </span>
            {item.badge}
          </li>
        ))}
      </ul>
    </div>
  )
}
