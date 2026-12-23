import { SeedArtwork, SeedTitle } from '@/components/playlist/seed-visuals'
import { useT } from '@/i18n/use-t'

export type SeedSong = Readonly<{
  id: string
  title: string
  credit?: string
  imageUrl?: string | null
  explicit?: boolean
  href?: string | null
}>

export function SeedSongList({ songs }: Readonly<{ songs: readonly SeedSong[] }>) {
  const t = useT()

  return (
    <ul className="space-y-2.5">
      {songs.map((song) => (
        <li key={song.id} className="flex min-w-0 items-center gap-3">
          <SeedArtwork
            imageUrl={song.imageUrl}
            title={song.title}
            rounded={false}
            className="size-10"
            initialClassName="text-body leading-6"
          />
          <div className="min-w-0">
            <SeedTitle
              name={song.title}
              explicit={song.explicit}
              href={song.href}
              linkLabel={t('guestResult.openTrackInSpotify', {
                track: song.title,
                artists: song.credit ?? '',
              })}
              className="font-semibold text-ink"
            />
            {song.credit ? (
              <p className="type-caption break-words text-ink-secondary">
                {song.credit}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
