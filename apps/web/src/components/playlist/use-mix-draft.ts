import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigationType } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import {
  MAX_ARTISTS,
  MAX_GENRES,
  activeSelectionFilters,
  emptySelectionFilters,
  type SelectionFilters,
} from '@melofuse/contracts'
import { GENERATION_ORDER_MODES } from '@/components/playlist/generation-form-shared'
import { useGenreMixPlaylistName } from '@/components/playlist/genre-mix-playlist-name'
import {
  MIX_DEFAULT_VALUES,
  clampedTrackCount,
  type MixFormValues,
  type MixSeedMode,
} from '@/components/playlist/mix-form-model'
import { useArtistPasteList } from '@/components/playlist/use-artist-paste-list'
import { useRecipeArtwork } from '@/hooks/use-recipe-artwork'
import { useRecipeReuse } from '@/hooks/use-recipe-reuse'
import { useUnsavedWork } from '@/hooks/use-unsaved-work'
import { useT } from '@/i18n/use-t'
import { api, type Artist, type Genre } from '@/lib/api'
import { buildDefaultPlaylistName } from '@/lib/playlist-name'
import {
  artistsWithArtwork,
  emptyExclusions,
  mixDraftFromRecipe,
  withoutExcludedArtist,
  withoutExcludedTrack,
  type RecipeExclusionsDraft,
  type UnavailableGenre,
} from '@/lib/recipe-reuse'
import { formatSongCount } from '@/lib/song-count'
import {
  estimateTrackCount,
  maxTracksPerArtist,
  maxTracksPerGenre,
  PLAYLIST_TRACK_CAP,
} from '@/lib/utils'
import { isRunBusy, usePlaylistRunStore } from '@/stores/playlist-run-store'

export function useMixDraft() {
  const t = useT()
  const [mode, setMode] = useState<MixSeedMode>('artists')
  const [artists, setArtists] = useState<Artist[]>([])
  const [genres, setGenres] = useState<Genre[]>([])
  const [appliedPreset, setAppliedPreset] = useState<Genre[] | null>(null)
  const [filters, setFilters] = useState<SelectionFilters>(
    emptySelectionFilters,
  )
  const [advancedExpanded, setAdvancedExpanded] = useState(false)
  const genreMixPlaylistName = useGenreMixPlaylistName()
  const [artistAdjustment, setArtistAdjustment] = useState<string | null>(null)
  const [genreAdjustment, setGenreAdjustment] = useState<string | null>(null)
  const reuse = useRecipeReuse('mix')
  const { search } = useLocation()
  const navigationType = useNavigationType()
  const [exclusions, setExclusions] = useState<RecipeExclusionsDraft>(emptyExclusions)
  const [unavailableGenres, setUnavailableGenres] = useState<UnavailableGenre[]>([])
  const [targetDurationMinutes, setTargetDurationMinutes] = useState<number | null>(null)
  const [constraintNote, setConstraintNote] = useState<string | null>(null)
  const [submittedSeeds, setSubmittedSeeds] = useState<{ id: string; name: string }[]>([])
  const [suggestionsEnabled, setSuggestionsEnabled] = useState(true)
  const [hydratedKey, setHydratedKey] = useState<string | null>(null)
  const clearDraftRef = useRef<() => void>(() => {})
  const catalogQuery = useQuery({
    queryKey: ['genres', 'catalog'],
    queryFn: api.listGenres,
    enabled: reuse.generation?.kind === 'genre_mix',
    staleTime: Infinity,
  })

  const artistTrackMax = maxTracksPerArtist(artists.length)
  const genreTrackMax = maxTracksPerGenre(genres.length)

  const formSchema = useMemo(
    () =>
      z.object({
        tracksPerArtist: z.number().int().min(1).max(artistTrackMax),
        tracksPerGenre: z.number().int().min(1).max(genreTrackMax),
        popularity: z.enum(['popular', 'balanced', 'rarities']),
        orderMode: z.enum(GENERATION_ORDER_MODES),
      }),
    [artistTrackMax, genreTrackMax],
  )

  const form = useForm<MixFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: MIX_DEFAULT_VALUES,
  })
  const paste = useArtistPasteList({
    artistCount: artists.length,
    onResolved: addResolvedArtists,
  })

  useUnsavedWork(
    artists.length > 0 ||
      genres.length > 0 ||
      paste.text.trim() !== '' ||
      form.formState.isDirty,
  )

  const tracksPerArtist = form.watch('tracksPerArtist')
  const tracksPerGenre = form.watch('tracksPerGenre')
  const popularity = form.watch('popularity')
  const orderMode = form.watch('orderMode')

  const playlistName = useMemo(() => {
    if (mode === 'artists') {
      return buildDefaultPlaylistName({
        names: artists.map((a) => a.name),
        translate: t,
      })
    }
    return genreMixPlaylistName(genres, filters.region)
  }, [mode, artists, genres, filters, genreMixPlaylistName, t])

  useLayoutEffect(() => {
    const next = clampedTrackCount(
      form.getValues('tracksPerArtist'),
      artistTrackMax,
      MIX_DEFAULT_VALUES.tracksPerArtist,
    )
    if (next === null) {
      return
    }
    form.setValue('tracksPerArtist', next, {
      shouldValidate: true,
      shouldDirty: true,
    })
    setArtistAdjustment(
      t('create.tracksAdjusted', { count: formatSongCount(next, t) }),
    )
  }, [artistTrackMax, form, t])

  useLayoutEffect(() => {
    const next = clampedTrackCount(
      form.getValues('tracksPerGenre'),
      genreTrackMax,
      MIX_DEFAULT_VALUES.tracksPerGenre,
    )
    if (next === null) {
      return
    }
    form.setValue('tracksPerGenre', next, {
      shouldValidate: true,
      shouldDirty: true,
    })
    setGenreAdjustment(
      t('create.tracksAdjusted', { count: formatSongCount(next, t) }),
    )
  }, [genreTrackMax, form, t])

  const { clear: clearPaste } = paste

  function clearReuseDraft() {
    setMode('artists')
    setArtists([])
    setGenres([])
    setUnavailableGenres([])
    setFilters(emptySelectionFilters())
    setExclusions(emptyExclusions())
    setTargetDurationMinutes(null)
    setConstraintNote(null)
    setSubmittedSeeds([])
    setSuggestionsEnabled(true)
    setAdvancedExpanded(false)
    clearPaste()
    setArtistAdjustment(null)
    setGenreAdjustment(null)
    form.reset(MIX_DEFAULT_VALUES)
    form.clearErrors()
    setHydratedKey(null)
    const run = usePlaylistRunStore.getState().run
    if (run?.spec.feature === 'mix' && !isRunBusy(run)) {
      usePlaylistRunStore.getState().discard()
    }
  }

  clearDraftRef.current = clearReuseDraft

  useEffect(() => {
    if (reuse.phase === 'off') {
      if (hydratedKey !== null) {
        clearDraftRef.current()
      }
      return
    }
    const generation = reuse.generation
    if (reuse.phase !== 'ready' || !generation || !reuse.reuseId || !reuse.userId) {
      return
    }
    if (generation.kind === 'genre_mix' && !catalogQuery.data) {
      return
    }
    const key = `${reuse.userId}:${reuse.reuseId}`
    if (hydratedKey === key) {
      return
    }
    const draft = mixDraftFromRecipe(generation, catalogQuery.data?.genres ?? [])
    if (!draft) {
      return
    }
    setMode(draft.mode)
    setArtists(draft.artists)
    setGenres(draft.genres)
    setUnavailableGenres(draft.unavailableGenres)
    setFilters(draft.filters)
    setExclusions(draft.exclusions)
    setTargetDurationMinutes(draft.targetDurationMinutes)
    setConstraintNote(null)
    setSubmittedSeeds([])
    setSuggestionsEnabled(false)
    setAdvancedExpanded(activeSelectionFilters(draft.filters).length > 0)
    clearPaste()
    setArtistAdjustment(null)
    setGenreAdjustment(null)
    form.reset({
      tracksPerArtist: draft.tracksPerArtist,
      tracksPerGenre: draft.tracksPerGenre,
      popularity: draft.popularity,
      orderMode: draft.orderMode,
    })
    form.clearErrors()
    setHydratedKey(key)
    const { run, returnTarget } = usePlaylistRunStore.getState()
    const isReturningToResult =
      navigationType === 'POP' &&
      returnTarget !== null &&
      returnTarget.runId === run?.id &&
      returnTarget.search === search
    if (run?.spec.feature === 'mix' && !isRunBusy(run) && !isReturningToResult) {
      usePlaylistRunStore.getState().discard()
    }
  }, [
    catalogQuery.data,
    clearPaste,
    form,
    hydratedKey,
    navigationType,
    reuse.generation,
    reuse.phase,
    reuse.reuseId,
    reuse.userId,
    search,
  ])

  const artwork = useRecipeArtwork({
    active: hydratedKey !== null && mode === 'artists' && artists.length > 0,
    scopeKey: hydratedKey,
    artistIds:
      mode === 'artists'
        ? artists.filter((artist) => !artist.imageUrl).map((artist) => artist.id)
        : [],
    trackIds: [],
  })
  const shownArtists = artistsWithArtwork(artists, artwork.artists)

  const sourceCount = mode === 'artists' ? artists.length : genres.length
  const tracksPerSource = mode === 'artists' ? tracksPerArtist : tracksPerGenre
  const estimate = useMemo(
    () => estimateTrackCount(sourceCount, tracksPerSource, PLAYLIST_TRACK_CAP),
    [sourceCount, tracksPerSource],
  )

  const selectedIds = useMemo(
    () => new Set(artists.map((a) => a.id)),
    [artists],
  )

  function addResolvedArtists(resolved: readonly Artist[]) {
    setArtists((prev) => {
      const map = new Map(prev.map((a) => [a.id, a]))
      for (const artist of resolved) {
        if (map.size >= MAX_ARTISTS) {
          break
        }
        map.set(artist.id, artist)
      }
      return Array.from(map.values())
    })
    form.clearErrors('root')
  }

  function chooseExplicitSize() {
    if (targetDurationMinutes === null) {
      return
    }
    setTargetDurationMinutes(null)
    setConstraintNote(t('reuse.durationCleared'))
  }

  function addArtist(artist: Artist) {
    setSuggestionsEnabled(true)
    setArtists((prev) => {
      if (prev.some((a) => a.id === artist.id) || prev.length >= MAX_ARTISTS) {
        return prev
      }
      return [...prev, artist]
    })
    form.clearErrors('root')
  }

  function removeArtist(id: string) {
    setSuggestionsEnabled(true)
    setArtists((prev) => prev.filter((a) => a.id !== id))
  }

  function toggleGenre(genre: Genre) {
    setGenres((prev) => {
      if (prev.some((g) => g.id === genre.id)) {
        return prev.filter((g) => g.id !== genre.id)
      }
      if (prev.length >= MAX_GENRES) {
        return prev
      }
      return [...prev, genre]
    })
    form.clearErrors('root')
  }

  function replaceGenres(next: readonly Genre[]) {
    const applied = [...next]
    setGenres(applied)
    setAppliedPreset(applied)
    form.clearErrors('root')
  }

  function removeGenre(id: string) {
    setGenres((prev) => prev.filter((g) => g.id !== id))
  }

  function changeMode(next: MixSeedMode) {
    setMode(next)
    form.clearErrors('root')
  }

  const catalogPending = reuse.generation?.kind === 'genre_mix' && catalogQuery.isPending
  const catalogFailed = reuse.generation?.kind === 'genre_mix' && catalogQuery.isError
  const recipeKey =
    reuse.userId && reuse.reuseId ? `${reuse.userId}:${reuse.reuseId}` : null
  const formReady =
    reuse.phase === 'off' ||
    (recipeKey !== null && hydratedKey === recipeKey && !catalogPending && !catalogFailed)
  const statusPhase: 'error' | 'unavailable' | 'loading' = catalogFailed || reuse.phase === 'error'
    ? 'error'
    : reuse.phase === 'unavailable'
      ? 'unavailable'
      : 'loading'
  function retryReuse() {
    reuse.retry()
    if (catalogFailed) {
      void catalogQuery.refetch()
    }
  }

  return {
    form,
    mode,
    changeMode,
    artists,
    shownArtists,
    selectedIds,
    addArtist,
    removeArtist,
    clearArtists: () => setArtists([]),
    suggestionsEnabled,
    paste,
    genres,
    toggleGenre,
    removeGenre,
    replaceGenres,
    isUntouchedPreset: genres === appliedPreset,
    clearGenres: () => setGenres([]),
    unavailableGenres,
    removeUnavailableGenre: (id: string) =>
      setUnavailableGenres((current) => current.filter((genre) => genre.id !== id)),
    filters,
    setFilters,
    exclusions,
    removeExcludedArtist: (name: string) =>
      setExclusions((current) => withoutExcludedArtist(current, name)),
    removeExcludedTrack: (title: string, artist: string | null) =>
      setExclusions((current) => withoutExcludedTrack(current, title, artist)),
    duration: { minutes: targetDurationMinutes, note: constraintNote },
    chooseExplicitSize,
    tracksPerSource,
    songs: estimate.total,
    popularity,
    orderMode,
    artistTracks: {
      count: tracksPerArtist,
      max: artistTrackMax,
      adjustment: artistAdjustment,
      clearAdjustment: () => setArtistAdjustment(null),
    },
    genreTracks: {
      count: tracksPerGenre,
      max: genreTrackMax,
      adjustment: genreAdjustment,
      clearAdjustment: () => setGenreAdjustment(null),
    },
    playlistName,
    submittedSeeds,
    setSubmittedSeeds,
    advancedExpanded,
    setAdvancedExpanded,
    clearDraft: clearReuseDraft,
    leaveReuse: reuse.leave,
    retryReuse,
    reuseStatus: formReady ? null : statusPhase,
    showReuseBanner: formReady && reuse.phase === 'ready',
    recipePending:
      reuse.phase !== 'off' && hydratedKey !== `${reuse.userId}:${reuse.reuseId}`,
  }
}
