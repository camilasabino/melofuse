import type { Ref } from 'react'
import { MAX_DISCOVER_ARTIST_SEEDS } from '@melofuse/contracts'
import type { Artist } from '@/lib/api'
import { ArtistChipList } from '@/components/artists/artist-chip-list'
import { ArtistSearch } from '@/components/artists/artist-search'
import { SelectionHeader } from '@/components/playlist/selection-header'
import type { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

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
    <div className="space-y-3">
      <SelectionHeader
        labelFor={seedSearchId}
        label={t('discover.artists')}
        count={artists.length}
        max={MAX_DISCOVER_ARTIST_SEEDS}
        clearLabel={t('create.clearAll')}
        onClear={onClear}
      />
      <ArtistSearch
        inputId={seedSearchId}
        errorId={seedErrorId}
        selectedIds={new Set(artists.map((artist) => artist.id))}
        onSelect={onSelect}
        disabled={isFull}
      />
      {isFull ? (
        <p className="type-caption text-ink-muted">
          {t('discover.seedLimitReached', { max: MAX_DISCOVER_ARTIST_SEEDS })}
        </p>
      ) : null}
      {artists.length > 0 ? (
        <div
          ref={chipRef}
          role="group"
          tabIndex={-1}
          aria-label={t('discover.selectedArtists', { names })}
          className={cn('rounded-card', focusRing)}
        >
          <ArtistChipList artists={artists} onRemove={onRemove} />
        </div>
      ) : null}
      {artists.length > 1 ? (
        <p className="type-caption text-ink-muted">{t('discover.seedsHint')}</p>
      ) : null}
    </div>
  )
}
