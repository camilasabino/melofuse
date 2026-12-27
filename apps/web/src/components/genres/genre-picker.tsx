import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { api, type Genre } from '@/lib/api'
import { Handwritten } from '@/components/brand/handwritten'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { SeedChip, SelectableChip } from '@/components/ui/chip'
import { FieldError } from '@/components/ui/feedback'
import { SearchField } from '@/components/ui/search-field'
import { SuggestMoreButton } from '@/components/ui/suggest-more-button'
import { Spinner } from '@/components/ui/spinner'
import { useSuggestionSeed } from '@/hooks/use-suggestion-seed'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

const EXPLORE_PAGE_SIZE = 8

type GenrePickerProps = Readonly<{
  selected: Genre[]
  max: number
  onToggle: (genre: Genre) => void
  errorId?: string
  shortcut?: ReactNode
  children: ReactNode
}>

function GenreCatalogResults({
  searching,
  visible,
  selectedIds,
  atLimit,
  searchFetching,
  searchEmpty,
  onSelect,
}: Readonly<{
  searching: boolean
  visible: Genre[]
  selectedIds: Set<string>
  atLimit: boolean
  searchFetching: boolean
  searchEmpty: boolean
  onSelect: (genre: Genre) => void
}>) {
  const t = useT()
  const label = useGenreLabel()
  return (
    <div className="space-y-2">
      <p className="type-label text-ink">
        {searching ? t('genre.results') : t('genre.mains')}
      </p>
      <div className="flex flex-wrap gap-2">
        {visible.map((genre) => {
          const isSelected = selectedIds.has(genre.id)
          return (
            <SelectableChip
              key={genre.id}
              selected={isSelected}
              disabled={!isSelected && atLimit}
              onClick={() => onSelect(genre)}
            >
              {label(genre)}
            </SelectableChip>
          )
        })}
        {searching && !searchFetching && searchEmpty ? (
          <p className="text-ink-secondary">{t('genre.empty')}</p>
        ) : null}
      </div>
    </div>
  )
}

function GenreExploreSection({
  seed,
  selected,
  explore,
  explorePage,
  exploreLoading,
  exploreFetching,
  exploreHasMore,
  atLimit,
  onSetSeedId,
  onSelect,
  onLoadMore,
}: Readonly<{
  seed: Genre
  selected: Genre[]
  explore: Genre[]
  explorePage: number
  exploreLoading: boolean
  exploreFetching: boolean
  exploreHasMore: boolean
  atLimit: boolean
  onSetSeedId: (id: string) => void
  onSelect: (genre: Genre) => void
  onLoadMore: () => void
}>) {
  const t = useT()
  const label = useGenreLabel()
  const emptyLabel =
    explorePage > 0 ? t('genre.exploreExhausted') : t('genre.exploreEmpty')

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <p className="type-label text-ink">
          {selected.length > 1
            ? t('create.suggestions')
            : t('create.suggestionsFor', { name: label(seed) })}
        </p>
        {selected.length > 1 ? (
          <div className="strip-row">
            <span className="type-caption text-ink-secondary">
              {t('genre.exploreSeedHint')}
            </span>
            {selected.map((genre) => (
              <SeedChip
                key={genre.id}
                active={genre.id === seed.id}
                onClick={() => onSetSeedId(genre.id)}
              >
                {label(genre)}
              </SeedChip>
            ))}
          </div>
        ) : null}
      </div>

      {exploreLoading ? (
        <div className="flex items-center gap-2 py-2 text-ink-secondary">
          <Spinner size="sm" />
          {t('common.loading')}
        </div>
      ) : null}

      {!exploreLoading && explore.length === 0 ? (
        <p className="text-ink-secondary">{emptyLabel}</p>
      ) : null}

      {explore.length > 0 ? (
        <ul className="strip-row">
          {explore.map((genre) => (
            <li key={genre.id}>
              <button
                type="button"
                disabled={atLimit}
                onClick={() => onSelect(genre)}
                aria-label={t('create.addSuggestion', { name: label(genre) })}
                className={cn(
                  'paper-strip inline-flex min-h-11 max-w-full items-center gap-2.5 px-4 pb-1 pt-1.5 text-left text-[1.375rem] leading-none',
                  'disabled:cursor-not-allowed disabled:opacity-40',
                  focusRing,
                )}
              >
                <Handwritten className="truncate">{label(genre)}</Handwritten>
                <Plus aria-hidden className="size-4 shrink-0" />
              </button>
            </li>
          ))}
          <li>
            <SuggestMoreButton
              hasMore={exploreHasMore}
              fetching={exploreFetching}
              moreLabel={t('genre.suggestMore')}
              doneLabel={t('genre.exploreExhausted')}
              onLoadMore={onLoadMore}
            />
          </li>
        </ul>
      ) : null}
      {explore.length === 0 && exploreHasMore ? (
        <SuggestMoreButton
          hasMore={exploreHasMore}
          fetching={exploreFetching}
          moreLabel={t('genre.suggestMore')}
          doneLabel={t('genre.exploreExhausted')}
          onLoadMore={onLoadMore}
        />
      ) : null}
    </div>
  )
}

function mergeExploreBatch(
  prev: Genre[],
  batch: Genre[],
  selectedIds: Set<string>,
  explorePage: number,
): Genre[] {
  const nextBatch = batch.filter((g) => !selectedIds.has(g.id))
  if (explorePage === 0) {
    return nextBatch
  }
  const seen = new Set(prev.map((g) => g.id))
  return [...prev, ...nextBatch.filter((g) => !seen.has(g.id))]
}

export function GenrePicker({
  selected,
  max,
  onToggle,
  errorId,
  shortcut,
  children,
}: GenrePickerProps) {
  const t = useT()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [explorePage, setExplorePage] = useState(0)
  const [exploreItems, setExploreItems] = useState<Genre[]>([])
  const { seed, setSeedId } = useSuggestionSeed(selected)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [query])

  const selectedIdsKey = selected.map((g) => g.id).join(',')
  const searching = debounced.length >= 1

  useEffect(() => {
    setExplorePage(0)
    setExploreItems([])
  }, [seed?.id, debounced])

  const catalogQuery = useQuery({
    queryKey: ['genres', 'catalog'],
    queryFn: api.listGenres,
  })

  const searchQuery = useQuery({
    queryKey: ['genres', 'search', debounced],
    queryFn: () =>
      api.searchGenres(debounced, {
        offset: 0,
        limit: EXPLORE_PAGE_SIZE * 2,
      }),
    enabled: searching,
    placeholderData: (previous) => previous,
  })

  const exploreRequestIds = useMemo(() => {
    if (!seed) {
      return []
    }
    const ids = selected.map((g) => g.id)
    return [...ids.filter((id) => id !== seed.id), seed.id]
  }, [selected, seed])

  const exploreQuery = useQuery({
    queryKey: ['genres', 'explore', seed?.id, selectedIdsKey, explorePage],
    queryFn: () =>
      api.exploreGenres(exploreRequestIds, {
        offset: explorePage * EXPLORE_PAGE_SIZE,
        limit: EXPLORE_PAGE_SIZE,
      }),
    enabled: selected.length > 0 && !searching && Boolean(seed),
    staleTime: 120_000,
  })

  const selectedIds = useMemo(
    () => new Set(selected.map((g) => g.id)),
    [selected],
  )

  useEffect(() => {
    const batch = exploreQuery.data?.genres
    if (!batch || searching) {
      return
    }
    setExploreItems((prev) =>
      mergeExploreBatch(prev, batch, selectedIds, explorePage),
    )
  }, [exploreQuery.data, explorePage, selectedIds, searching])

  const catalog = catalogQuery.data?.genres ?? []
  const searchResults = searchQuery.data?.genres ?? []
  const visible = searching ? searchResults : catalog
  const explore = exploreItems.filter((g) => !selectedIds.has(g.id))
  const atLimit = selected.length >= max
  const showExplore =
    selected.length > 0 && !atLimit && !searching && Boolean(seed)

  function selectGenre(genre: Genre) {
    onToggle(genre)
    setQuery('')
    setDebounced('')
    setExplorePage(0)
    setExploreItems([])
  }

  return (
    <>
      <SearchField
        className="board-search"
        value={query}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        onChange={(value) => {
          setQuery(value)
          if (!value) {
            setDebounced('')
          }
        }}
        placeholder={t('genre.searchPlaceholder')}
        clearLabel={t('search.clear')}
        loading={catalogQuery.isFetching || (searching && searchQuery.isFetching)}
      />

      {shortcut}

      {catalogQuery.isError ? (
        <FieldError>{t('genre.loadError')}</FieldError>
      ) : (
        <GenreCatalogResults
          searching={searching}
          visible={visible}
          selectedIds={selectedIds}
          atLimit={atLimit}
          searchFetching={searchQuery.isFetching}
          searchEmpty={searchResults.length === 0}
          onSelect={selectGenre}
        />
      )}

      {children}

      {showExplore && seed ? (
        <GenreExploreSection
          seed={seed}
          selected={selected}
          explore={explore}
          explorePage={explorePage}
          exploreLoading={exploreQuery.isLoading}
          exploreFetching={exploreQuery.isFetching}
          exploreHasMore={exploreQuery.data?.hasMore ?? false}
          atLimit={atLimit}
          onSetSeedId={setSeedId}
          onSelect={selectGenre}
          onLoadMore={() => setExplorePage((p) => p + 1)}
        />
      ) : null}
    </>
  )
}
