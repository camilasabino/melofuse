import type { Ref } from 'react'
import { MAX_DISCOVER_TRACK_SEEDS } from '@melofuse/contracts'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { DiscoverSeedBoard } from '@/components/playlist/discover-seed-board'
import { SeedArtwork } from '@/components/playlist/seed-visuals'
import { TrackSearch } from '@/components/tracks/track-search'
import { Label } from '@/components/ui/label'
import type { useT } from '@/i18n/use-t'
import type { DiscoverTrackSeed } from '@/lib/recipe-reuse'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { formatCreditedArtists } from '@/lib/utils'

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
  const seeds = tracks.map((track): BoardSeed => {
    const credit = formatCreditedArtists(track)
    return {
      id: track.id,
      name: track.name,
      visual: <SeedArtwork imageUrl={track.albumImageUrl} title={track.name} />,
      credit,
      explicit: track.explicit,
      href: trackSpotifyUrl(track),
      linkLabel: t('guestResult.openTrackInSpotify', {
        track: track.name,
        artists: credit,
      }),
      removeLabel: t('discover.removeTrack', { name: track.name }),
      onRemove: () => onRemove(track.id),
    }
  })

  return (
    <>
      <div className="board-search">
        <Label htmlFor={seedSearchId} className="sr-only">
          {t('discover.songs')}
        </Label>
        <TrackSearch
          inputId={seedSearchId}
          errorId={seedErrorId}
          selectedIds={new Set(tracks.map((track) => track.id))}
          onSelect={onSelect}
          disabled={isFull}
        />
      </div>
      <DiscoverSeedBoard
        seeds={seeds}
        capacity={MAX_DISCOVER_TRACK_SEEDS}
        selectionLabel={t('discover.selectedSongs', { names })}
        limitNote={t('discover.songLimitReached', { max: MAX_DISCOVER_TRACK_SEEDS })}
        blendNote={t('discover.songSeedsHint')}
        groupRef={chipRef}
        onClear={onClear}
      />
    </>
  )
}
