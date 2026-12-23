import type { Ref } from 'react'
import { MAX_DISCOVER_ARTIST_SEEDS } from '@melofuse/contracts'
import { artistBoardSeeds } from '@/components/artists/artist-board-seeds'
import { ArtistSearch } from '@/components/artists/artist-search'
import { DiscoverSeedBoard } from '@/components/playlist/discover-seed-board'
import { Label } from '@/components/ui/label'
import type { useT } from '@/i18n/use-t'
import type { Artist } from '@/lib/api'

export function DiscoverArtistSeeds({
  artists,
  seedSearchId,
  seedErrorId,
  chipRef,
  onSelect,
  onRemove,
  onClear,
  t,
}: Readonly<{
  artists: Artist[]
  seedSearchId: string
  seedErrorId?: string
  chipRef?: Ref<HTMLDivElement>
  onSelect: (artist: Artist) => void
  onRemove: (id: string) => void
  onClear: () => void
  t: ReturnType<typeof useT>
}>) {
  const isFull = artists.length >= MAX_DISCOVER_ARTIST_SEEDS
  const names = artists.map((artist) => artist.name).join(', ')

  return (
    <>
      <div className="board-search">
        <Label htmlFor={seedSearchId} className="sr-only">
          {t('discover.artists')}
        </Label>
        <ArtistSearch
          inputId={seedSearchId}
          errorId={seedErrorId}
          selectedIds={new Set(artists.map((artist) => artist.id))}
          onSelect={onSelect}
          disabled={isFull}
        />
      </div>
      <DiscoverSeedBoard
        seeds={artistBoardSeeds(artists, onRemove, t)}
        capacity={MAX_DISCOVER_ARTIST_SEEDS}
        selectionLabel={t('discover.selectedArtists', { names })}
        limitNote={t('discover.seedLimitReached', { max: MAX_DISCOVER_ARTIST_SEEDS })}
        blendNote={t('discover.seedsHint')}
        groupRef={chipRef}
        onClear={onClear}
      />
    </>
  )
}
