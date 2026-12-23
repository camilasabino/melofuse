import type { Ref } from 'react'
import { X } from 'lucide-react'
import { MAX_DISCOVER_TRACK_SEEDS } from '@melofuse/contracts'
import type { DiscoverTrackSeed } from '@/lib/recipe-reuse'
import { ProviderCredits } from '@/components/brand/provider-credits'
import { SeedArtwork, SeedTitle } from '@/components/playlist/seed-visuals'
import { SelectionHeader } from '@/components/playlist/selection-header'
import { TrackSearch } from '@/components/tracks/track-search'
import type { useT } from '@/i18n/use-t'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { cn, focusRing, formatCreditedArtists } from '@/lib/utils'

export function DiscoverTrackSeeds({
  tracks,
  seedSearchId,
  seedErrorId,
  chipRef,
  onSelect,
  onRemove,
  onClear,
  t,
}: Readonly<{
  tracks: DiscoverTrackSeed[]
  seedSearchId: string
  seedErrorId?: string
  chipRef?: Ref<HTMLDivElement>
  onSelect: (track: DiscoverTrackSeed) => void
  onRemove: (id: string) => void
  onClear: () => void
  t: ReturnType<typeof useT>
}>) {
  const isFull = tracks.length >= MAX_DISCOVER_TRACK_SEEDS
  const names = tracks.map((track) => track.name).join(', ')

  return (
    <div className="space-y-3">
      <SelectionHeader
        labelFor={seedSearchId}
        label={t('discover.songs')}
        count={tracks.length}
        max={MAX_DISCOVER_TRACK_SEEDS}
        clearLabel={t('create.clearAll')}
        onClear={onClear}
      />
      <TrackSearch
        inputId={seedSearchId}
        errorId={seedErrorId}
        selectedIds={new Set(tracks.map((track) => track.id))}
        onSelect={onSelect}
        disabled={isFull}
      />
      {isFull ? (
        <p className="type-caption text-ink-muted">
          {t('discover.songLimitReached', { max: MAX_DISCOVER_TRACK_SEEDS })}
        </p>
      ) : null}
      {tracks.length > 0 ? (
        <div
          ref={chipRef}
          role="group"
          tabIndex={-1}
          aria-label={t('discover.selectedSongs', { names })}
          className={cn('space-y-3 rounded-card', focusRing)}
        >
          <ul className="flex flex-wrap gap-2">
            {tracks.map((track) => (
              <TrackSeedChip
                key={track.id}
                track={track}
                onRemove={() => onRemove(track.id)}
                t={t}
              />
            ))}
          </ul>
          <ProviderCredits spotify />
        </div>
      ) : null}
      {tracks.length > 1 ? (
        <p className="type-caption text-ink-muted">{t('discover.songSeedsHint')}</p>
      ) : null}
    </div>
  )
}

function TrackSeedChip({
  track,
  onRemove,
  t,
}: Readonly<{
  track: DiscoverTrackSeed
  onRemove: () => void
  t: ReturnType<typeof useT>
}>) {
  const credit = formatCreditedArtists(track)

  return (
    <li className="animate-chip-in inline-flex max-w-full items-center gap-2.5 rounded-control bg-tile shadow-[inset_0_1px_0_var(--color-control)] py-1.5 pl-1.5 pr-1">
      <SeedArtwork
        imageUrl={track.albumImageUrl}
        title={track.name}
        rounded={false}
        className="size-10"
        initialClassName="text-body leading-6"
      />
      <div className="min-w-0">
        <SeedTitle
          name={track.name}
          explicit={track.explicit}
          href={trackSpotifyUrl(track)}
          linkLabel={t('guestResult.openTrackInSpotify', {
            track: track.name,
            artists: credit,
          })}
          className="type-control font-semibold text-ink"
        />
        {credit ? (
          <p className="type-caption break-words text-ink-secondary">{credit}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onRemove}
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-hover-strong hover:text-ink disabled:pointer-events-none disabled:opacity-50',
          focusRing,
        )}
        aria-label={t('discover.removeTrack', { name: track.name })}
      >
        <X aria-hidden className="size-4" />
      </button>
    </li>
  )
}
