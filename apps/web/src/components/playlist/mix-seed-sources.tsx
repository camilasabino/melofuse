import { useId, type ReactNode } from 'react'
import { ChevronDown, Music2 } from 'lucide-react'
import { MAX_ARTISTS, MAX_GENRES } from '@melofuse/contracts'
import { ArtistSearch } from '@/components/artists/artist-search'
import { ArtistSimilarSuggestions } from '@/components/artists/artist-similar'
import { GenrePicker } from '@/components/genres/genre-picker'
import { MoodPresetSelect } from '@/components/genres/mood-preset-select'
import { SelectionBar } from '@/components/playlist/selection-bar'
import type { useArtistPasteList } from '@/components/playlist/use-artist-paste-list'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/feedback'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useT } from '@/i18n/use-t'
import type { Artist, Genre } from '@/lib/api'
import { cn, focusRing } from '@/lib/utils'

export function MixArtistSource({
  artists,
  mixer,
  seedErrorId,
  selectedIds,
  onAddArtist,
  onClearArtists,
  paste,
  suggestionsEnabled,
}: Readonly<{
  artists: Artist[]
  mixer: ReactNode
  seedErrorId?: string
  selectedIds: Set<string>
  onAddArtist: (artist: Artist) => void
  onClearArtists: () => void
  paste: ReturnType<typeof useArtistPasteList>
  suggestionsEnabled: boolean
}>) {
  const t = useT()
  const searchId = useId()
  const pasteRegionId = useId()

  return (
    <>
      <div className="board-search">
        <Label htmlFor={searchId} className="sr-only">
          {t('create.artists')}
        </Label>
        <ArtistSearch
          inputId={searchId}
          errorId={seedErrorId}
          selectedIds={selectedIds}
          onSelect={onAddArtist}
          disabled={artists.length >= MAX_ARTISTS}
        />
      </div>
      <div>
        {mixer}
        <SelectionBar
          count={artists.length}
          max={MAX_ARTISTS}
          onClear={onClearArtists}
          fromSpotify
        >
          <button
            type="button"
            aria-expanded={paste.open}
            aria-controls={pasteRegionId}
            onClick={paste.toggle}
            className={cn(
              'inline-flex min-h-11 items-center gap-1.5 rounded-control px-2.5 type-control font-medium text-ink-secondary transition-colors hover:bg-hover hover:text-ink',
              focusRing,
            )}
          >
            {t('create.paste')}
            <ChevronDown
              aria-hidden
              className={cn(
                'size-4 transition-transform motion-reduce:transition-none',
                paste.open && 'rotate-180',
              )}
            />
          </button>
        </SelectionBar>
        <PasteArtists regionId={pasteRegionId} paste={paste} />
      </div>
      <ArtistSimilarSuggestions
        selected={artists}
        max={MAX_ARTISTS}
        enabled={suggestionsEnabled}
        onSelect={onAddArtist}
      />
    </>
  )
}

function PasteArtists({
  regionId,
  paste,
}: Readonly<{ regionId: string; paste: ReturnType<typeof useArtistPasteList> }>) {
  const t = useT()
  const inputId = useId()
  const hintId = useId()
  const errorId = useId()

  return (
    <div id={regionId} hidden={!paste.open} className="space-y-2 pt-1.5">
      <Label htmlFor={inputId} className="sr-only">
        {t('create.paste')}
      </Label>
      <Textarea
        id={inputId}
        placeholder={t('create.pastePlaceholder')}
        value={paste.text}
        onChange={(e) => paste.setText(e.target.value)}
        aria-invalid={paste.error ? true : undefined}
        aria-describedby={paste.error ? `${errorId} ${hintId}` : hintId}
        rows={4}
      />
      <p id={hintId} className="type-caption text-ink-secondary">
        {t('create.pasteHint')}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={paste.resolve}
          loading={paste.pending}
          disabled={!paste.text.trim()}
        >
          {!paste.pending ? <Music2 aria-hidden className="size-4" /> : null}
          {t('create.resolve')}
        </Button>
        <FieldError id={errorId} role="alert">
          {paste.error}
        </FieldError>
      </div>
    </div>
  )
}

export function MixGenreSource({
  genres,
  mixer,
  seedErrorId,
  onToggleGenre,
  isUntouchedPreset,
  onApplyMood,
  onClearGenres,
}: Readonly<{
  genres: Genre[]
  mixer: ReactNode
  seedErrorId?: string
  onToggleGenre: (genre: Genre) => void
  isUntouchedPreset: boolean
  onApplyMood: (genres: readonly Genre[]) => void
  onClearGenres: () => void
}>) {
  return (
    <GenrePicker
      selected={genres}
      max={MAX_GENRES}
      onToggle={onToggleGenre}
      errorId={seedErrorId}
      shortcut={
        <MoodPresetSelect
          selected={genres}
          isUntouchedPreset={isUntouchedPreset}
          onApply={onApplyMood}
        />
      }
    >
      <div>
        {mixer}
        <SelectionBar count={genres.length} max={MAX_GENRES} onClear={onClearGenres} />
      </div>
    </GenrePicker>
  )
}
