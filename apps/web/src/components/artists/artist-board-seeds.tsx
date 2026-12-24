import { artistLabels } from '@/components/artists/artist-labels'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { SeedArtwork } from '@/components/playlist/seed-visuals'
import type { useT } from '@/i18n/use-t'
import type { Artist } from '@/lib/api'
import { artistSpotifyUrl } from '@/lib/spotify-links'

export function artistBoardSeeds(
  artists: readonly Artist[],
  onRemove: (id: string) => void,
  t: ReturnType<typeof useT>,
): BoardSeed[] {
  const labels = artistLabels(artists)

  return artists.map((artist) => {
    const name = labels.get(artist.id) ?? artist.name
    return {
      id: artist.id,
      name,
      visual: <SeedArtwork imageUrl={artist.imageUrl} title={artist.name} />,
      href: artistSpotifyUrl(artist),
      linkLabel: t('spotify.openArtist', { name }),
      removeLabel: t('create.removeArtist', { name }),
      onRemove: () => onRemove(artist.id),
    }
  })
}
