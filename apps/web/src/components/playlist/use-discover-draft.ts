import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  MAX_DISCOVER_ARTIST_SEEDS,
  MAX_DISCOVER_TRACK_SEEDS,
  activeSelectionFilters,
  emptySelectionFilters,
  supportedSelectionFilters,
  type SelectionFilters,
} from '@melofuse/contracts'
import {
  DISCOVER_DEFAULT_VALUES,
  discoverFormSchema,
  type DiscoverFormValues,
} from '@/components/playlist/discover-form-model'
import {
  fitMaxArtists,
  type MaxArtistsClamp,
} from '@/components/playlist/discover-max-artists'
import type { DiscoverSeedMode } from '@/components/playlist/discover-seed-field'
import {
  resultSeedId,
  type DiscoverResultSeed,
  type DiscoverSeedArrival,
} from '@/components/playlist/discover-seed-handoff'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useRecipeArtwork } from '@/hooks/use-recipe-artwork'
import { useRecipeReuse } from '@/hooks/use-recipe-reuse'
import { useUnsavedWork } from '@/hooks/use-unsaved-work'
import { useT } from '@/i18n/use-t'
import type { Artist } from '@/lib/api'
import {
  artistsWithArtwork,
  discoverDraftFromRecipe,
  emptyExclusions,
  tracksWithArtwork,
  withoutExcludedArtist,
  withoutExcludedTrack,
  type DiscoverTrackSeed,
  type RecipeExclusionsDraft,
} from '@/lib/recipe-reuse'
import { isRunBusy, usePlaylistRunStore } from '@/stores/playlist-run-store'

export function useDiscoverDraft() {
  const t = useT()
  const capabilities = useCapabilities()
  const [seedMode, setSeedMode] = useState<DiscoverSeedMode>('artist')
  const [artists, setArtists] = useState<Artist[]>([])
  const [tracks, setTracks] = useState<DiscoverTrackSeed[]>([])
  const reuse = useRecipeReuse('discover')
  const [exclusions, setExclusions] = useState<RecipeExclusionsDraft>(emptyExclusions)
  const [targetDurationMinutes, setTargetDurationMinutes] = useState<number | null>(null)
  const [constraintNote, setConstraintNote] = useState<string | null>(null)
  const [maxArtistsClamp, setMaxArtistsClamp] = useState<MaxArtistsClamp | null>(null)
  const [submittedSeeds, setSubmittedSeeds] = useState<{ id: string; name: string }[]>([])
  const [hydratedKey, setHydratedKey] = useState<string | null>(null)
  const clearDraftRef = useRef<() => void>(() => {})
  const [filters, setFilters] = useState<SelectionFilters>(emptySelectionFilters)
  const [advancedExpanded, setAdvancedExpanded] = useState(false)
  const [offeredSeedId, setOfferedSeedId] = useState<string | null>(null)

  const form = useForm<DiscoverFormValues>({
    resolver: zodResolver(discoverFormSchema),
    defaultValues: DISCOVER_DEFAULT_VALUES,
  })

  useUnsavedWork(artists.length > 0 || tracks.length > 0 || form.formState.isDirty)

  function clearReuseDraft() {
    setSeedMode('artist')
    setArtists([])
    setTracks([])
    setFilters(emptySelectionFilters())
    setExclusions(emptyExclusions())
    setTargetDurationMinutes(null)
    setConstraintNote(null)
    setMaxArtistsClamp(null)
    setSubmittedSeeds([])
    setAdvancedExpanded(false)
    form.reset(DISCOVER_DEFAULT_VALUES)
    form.clearErrors()
    setHydratedKey(null)
    const run = usePlaylistRunStore.getState().run
    if (run?.spec.feature === 'discover' && !isRunBusy(run)) {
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
    const key = `${reuse.userId}:${reuse.reuseId}`
    if (hydratedKey === key) {
      return
    }
    const draft = discoverDraftFromRecipe(generation)
    if (!draft) {
      return
    }
    setSeedMode(draft.seedMode)
    setArtists(draft.artists)
    setTracks(draft.tracks)
    setFilters(draft.filters)
    setExclusions(draft.exclusions)
    setTargetDurationMinutes(draft.targetDurationMinutes)
    setConstraintNote(null)
    setSubmittedSeeds([])
    const fitted = fitMaxArtists(draft.maxArtists, draft.targetTrackCount)
    setMaxArtistsClamp(fitted.clamp)
    setAdvancedExpanded(activeSelectionFilters(draft.filters).length > 0)
    form.reset({
      popularity: draft.popularity,
      targetTrackCount: draft.targetTrackCount,
      orderMode: draft.orderMode,
      maxArtists: fitted.value,
    })
    form.clearErrors()
    setHydratedKey(key)
    const run = usePlaylistRunStore.getState().run
    if (run?.spec.feature === 'discover' && !isRunBusy(run)) {
      usePlaylistRunStore.getState().discard()
    }
  }, [form, hydratedKey, reuse.generation, reuse.phase, reuse.reuseId, reuse.userId])

  const artwork = useRecipeArtwork({
    active:
      hydratedKey !== null &&
      ((seedMode === 'artist' && artists.length > 0) ||
        (seedMode === 'track' && tracks.length > 0)),
    scopeKey: hydratedKey,
    artistIds:
      seedMode === 'artist'
        ? artists
            .filter((artist) => !artist.imageUrl && artist.id !== offeredSeedId)
            .map((artist) => artist.id)
        : [],
    trackIds:
      seedMode === 'track'
        ? tracks
            .filter((track) => !track.albumImageUrl && track.id !== offeredSeedId)
            .map((track) => track.id)
        : [],
  })
  const offeredArtist =
    seedMode === 'artist'
      ? artists.find((artist) => artist.id === offeredSeedId && !artist.imageUrl)
      : undefined
  const offeredArtwork = useRecipeArtwork({
    active: capabilities.mode === 'spotify' && offeredArtist !== undefined,
    scopeKey: offeredSeedId,
    artistIds: offeredArtist ? [offeredArtist.id] : [],
    trackIds: [],
  })
  const shownArtists = artistsWithArtwork(artists, {
    ...artwork.artists,
    ...offeredArtwork.artists,
  })
  const shownTracks = tracksWithArtwork(tracks, artwork.tracks)

  function changeSeedMode(next: DiscoverSeedMode) {
    setSeedMode(next)
    form.clearErrors('root')
  }

  function addArtist(next: Artist) {
    setArtists((current) =>
      current.some((artist) => artist.id === next.id) ||
      current.length >= MAX_DISCOVER_ARTIST_SEEDS
        ? current
        : [...current, next],
    )
    form.clearErrors('root')
  }

  function addTrack(next: DiscoverTrackSeed) {
    setTracks((current) =>
      current.some((track) => track.id === next.id) ||
      current.length >= MAX_DISCOVER_TRACK_SEEDS
        ? current
        : [...current, next],
    )
    form.clearErrors('root')
  }

  function chooseExplicitSize() {
    if (targetDurationMinutes === null) {
      return
    }
    setTargetDurationMinutes(null)
    setConstraintNote(t('reuse.durationCleared'))
  }

  function changeMaxArtists(next: number) {
    form.setValue('maxArtists', next, { shouldDirty: true })
    setMaxArtistsClamp(null)
  }

  function fitMaxArtistsToSongs(songs: number) {
    const fitted = fitMaxArtists(form.getValues('maxArtists'), songs)
    if (fitted.clamp) {
      form.setValue('maxArtists', fitted.value, { shouldDirty: true })
    }
    setMaxArtistsClamp(
      (current) => fitted.clamp ?? (current?.cause === 'control' ? current : null),
    )
  }

  function placeSeed(seed: DiscoverResultSeed) {
    const kind = seed.kind === 'artist' ? 'discover_artist' : 'discover_track'
    setSeedMode(seed.kind)
    if (seed.kind === 'artist') {
      setArtists([seed.artist])
    } else {
      setTracks([seed.track])
    }
    setFilters((current) => supportedSelectionFilters(kind, current))
    setOfferedSeedId(resultSeedId(seed))
    setMaxArtistsClamp(null)
    form.clearErrors('root')
  }

  function placeSeedWithSettings({ seed, carry }: DiscoverSeedArrival) {
    const kind = seed.kind === 'artist' ? 'discover_artist' : 'discover_track'
    const carried = supportedSelectionFilters(kind, carry.filters)
    placeSeed(seed)
    setFilters(carried)
    setAdvancedExpanded(activeSelectionFilters(carried).length > 0)
    form.reset({
      ...DISCOVER_DEFAULT_VALUES,
      popularity: carry.popularity ?? DISCOVER_DEFAULT_VALUES.popularity,
      orderMode: carry.orderMode ?? DISCOVER_DEFAULT_VALUES.orderMode,
    })
  }

  const targetTrackCount = form.watch('targetTrackCount')
  const popularity = form.watch('popularity')
  const orderMode = form.watch('orderMode')
  const maxArtists = form.watch('maxArtists')
  const recipeKey =
    reuse.userId && reuse.reuseId ? `${reuse.userId}:${reuse.reuseId}` : null
  const formReady = reuse.phase === 'off' || (recipeKey !== null && hydratedKey === recipeKey)
  const statusPhase: 'error' | 'unavailable' | 'loading' =
    reuse.phase === 'error' ? 'error' : reuse.phase === 'unavailable' ? 'unavailable' : 'loading'

  return {
    form,
    seedMode,
    changeSeedMode,
    artists,
    shownArtists,
    addArtist,
    removeArtist: (id: string) =>
      setArtists((current) => current.filter((artist) => artist.id !== id)),
    clearArtists: () => setArtists([]),
    tracks,
    shownTracks,
    addTrack,
    removeTrack: (id: string) =>
      setTracks((current) => current.filter((track) => track.id !== id)),
    clearTracks: () => setTracks([]),
    placeSeed,
    placeSeedWithSettings,
    filters,
    setFilters,
    exclusions,
    removeExcludedArtist: (name: string) =>
      setExclusions((current) => withoutExcludedArtist(current, name)),
    removeExcludedTrack: (title: string, artist: string | null) =>
      setExclusions((current) => withoutExcludedTrack(current, title, artist)),
    duration: { minutes: targetDurationMinutes, note: constraintNote },
    chooseExplicitSize,
    targetTrackCount,
    fitMaxArtistsToSongs,
    maxArtists,
    maxArtistsClamp,
    changeMaxArtists,
    popularity,
    orderMode,
    submittedSeeds,
    setSubmittedSeeds,
    advancedExpanded,
    setAdvancedExpanded,
    clearDraft: clearReuseDraft,
    leaveReuse: reuse.leave,
    retryReuse: reuse.retry,
    reuseStatus: formReady ? null : statusPhase,
    showReuseBanner: formReady && reuse.phase === 'ready',
    recipePending:
      reuse.phase !== 'off' && hydratedKey !== `${reuse.userId}:${reuse.reuseId}`,
  }
}
