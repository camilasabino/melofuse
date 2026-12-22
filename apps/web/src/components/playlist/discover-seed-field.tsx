import type { Ref } from 'react'
import type { Artist } from '@/lib/api'
import type { DiscoverTrackSeed } from '@/lib/recipe-reuse'
import { DiscoverArtistSeeds } from '@/components/playlist/discover-artist-seeds'
import { DiscoverTrackSeeds } from '@/components/playlist/discover-track-seeds'
import type { useT } from '@/i18n/use-t'

export type DiscoverSeedMode = 'artist' | 'track'

export function DiscoverSeedField({
  seedMode,
  artists,
  tracks,
  seedSearchId,
  seedErrorId,
  onSelectArtist,
  onSelectTrack,
  onRemoveArtist,
  onClearArtists,
  onRemoveTrack,
  onClearTracks,
  chipRef,
  t,
}: Readonly<{
  seedMode: DiscoverSeedMode
  artists: Artist[]
  tracks: DiscoverTrackSeed[]
  seedSearchId: string
  seedErrorId?: string
  onSelectArtist: (artist: Artist) => void
  onSelectTrack: (track: DiscoverTrackSeed) => void
  onRemoveArtist: (id: string) => void
  onClearArtists: () => void
  onRemoveTrack: (id: string) => void
  onClearTracks: () => void
  chipRef?: Ref<HTMLDivElement>
  t: ReturnType<typeof useT>
}>) {
  if (seedMode === 'artist') {
    return (
      <DiscoverArtistSeeds
        artists={artists}
        seedSearchId={seedSearchId}
        seedErrorId={seedErrorId}
        chipRef={chipRef}
        onSelect={onSelectArtist}
        onRemove={onRemoveArtist}
        onClear={onClearArtists}
        t={t}
      />
    )
  }
  return (
    <DiscoverTrackSeeds
      tracks={tracks}
      seedSearchId={seedSearchId}
      seedErrorId={seedErrorId}
      chipRef={chipRef}
      onSelect={onSelectTrack}
      onRemove={onRemoveTrack}
      onClear={onClearTracks}
      t={t}
    />
  )
}
