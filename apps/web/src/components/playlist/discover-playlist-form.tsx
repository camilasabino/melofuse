import { useEffect, useId, useRef, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Compass } from 'lucide-react'
import {
  type Artist,
  type GenerateDiscoverRequest,
} from '@/lib/api'
import {
  MAX_DISCOVER_ARTIST_SEEDS,
  MAX_DISCOVER_TRACK_SEEDS,
  MAX_TRACKS,
  MIN_DISCOVER_TRACKS,
  DiscoverMaxArtistsSchema,
  DiscoverTrackTargetSchema,
  activeSelectionFilters,
  discoverArtistSeeds,
  discoverTrackSeeds,
  emptySelectionFilters,
  supportedSelectionFilters,
  type SelectionFilters,
} from '@melofuse/contracts'
import {
  DiscoverRecipePanel,
  type DiscoverRecipeSeed,
} from '@/components/playlist/discover-recipe-panel'
import {
  appliedMaxArtists,
  effectiveMaxArtists,
  fitMaxArtists,
} from '@/components/playlist/discover-max-artists'
import { DiscoverMaxArtistsControl } from '@/components/playlist/discover-max-artists-control'
import {
  DiscoverSeedField,
  type DiscoverSeedMode,
} from '@/components/playlist/discover-seed-field'
import { GenerationResultPanel } from '@/components/playlist/generation-result-panel'
import { AdvancedOptions } from '@/components/playlist/generation-advanced'
import { useAdvancedSummary } from '@/components/playlist/use-advanced-summary'
import {
  FamiliarityControl,
  GENERATION_ORDER_MODES,
  GenerationSettingsCollapse,
  GenerationSubmitBar,
  GenerationWorkspace,
  OrderControl,
} from '@/components/playlist/generation-form-shared'
import { runFailureView } from '@/components/playlist/generation-result-helpers'
import { generationFormCopy, PLAYLIST_RUN_COPY } from '@/components/playlist/playlist-run-copy'
import { ReplacePreviewDialog } from '@/components/playlist/replace-preview-dialog'
import { DiscoverBackLink } from '@/components/playlist/discover-back-link'
import { DiscoverFromResultProvider } from '@/components/playlist/discover-from-result'
import { runResultSource } from '@/components/playlist/discover-result-source'
import {
  resultSeedId,
  resultSeedName,
  type DiscoverResultSeed,
  type DiscoverSeedArrival,
} from '@/components/playlist/discover-seed-handoff'
import { ResultFilterFields } from '@/components/playlist/result-filter-fields'
import {
  buildGenerationSummary,
  buildRecipeSummary,
  recreateNote,
} from '@/components/playlist/generation-options'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
import { RangeSlider } from '@/components/ui/range-slider'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { useT } from '@/i18n/use-t'
import { dismissResultOffer } from '@/lib/spotify-preview-offer'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { formatCreditedArtists } from '@/lib/utils'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useCopiedLink } from '@/hooks/use-generation-feedback'
import { useDiscoverSeedArrival } from '@/hooks/use-discover-seed-arrival'
import {
  outcomeFillRequestCount,
  outcomePlaylist,
  outcomeTrackCount,
} from '@/lib/playlist-generation'
import {
  scrollIntoViewRespectingMotion,
  useGenerationSettingsCollapse,
} from '@/hooks/use-generation-settings-collapse'
import { ResumePreviewOffer } from '@/components/playlist/resume-preview-offer'
import { usePlaylistRun } from '@/hooks/use-playlist-run'
import { useRecipeArtwork } from '@/hooks/use-recipe-artwork'
import { useRecipeReuse } from '@/hooks/use-recipe-reuse'
import { useSeedPresentation } from '@/hooks/use-seed-presentation'
import { useUnsavedWork } from '@/hooks/use-unsaved-work'
import {
  buildDiscoverArtistDescription,
  buildDiscoverTracksDescription,
} from '@/lib/playlist-name'
import { formatSongCount } from '@/lib/song-count'
import {
  DISCOVER_TRACK_COUNT,
  artistsWithArtwork,
  discoverDraftFromRecipe,
  discoverTrackRequestSeed,
  emptyExclusions,
  omittedSeedNames,
  recipeConstraintPayload,
  tracksWithArtwork,
  type DiscoverTrackSeed,
  type RecipeExclusionsDraft,
} from '@/lib/recipe-reuse'
import { useLocaleStore } from '@/i18n/use-locale'
import { isRunBusy, usePlaylistRunStore } from '@/stores/playlist-run-store'
import {
  RecipeDurationControl,
  RecipeExclusionList,
  RecipeOutcomeNotes,
  RecipeReuseBanner,
  RecipeReuseStatus,
} from '@/components/playlist/recipe-reuse-panel'
import { panelVariants } from '@/components/ui/panel-styles'

type SeedMode = DiscoverSeedMode

const DEFAULT_DISCOVER_TRACK_COUNT = DISCOVER_TRACK_COUNT

const formSchema = z.object({
  popularity: z.enum(['popular', 'balanced', 'rarities']),
  targetTrackCount: DiscoverTrackTargetSchema,
  orderMode: z.enum(GENERATION_ORDER_MODES),
  maxArtists: DiscoverMaxArtistsSchema.nullable(),
})

type FormValues = z.infer<typeof formSchema>

const DEFAULT_VALUES: FormValues = {
  popularity: 'balanced',
  targetTrackCount: DEFAULT_DISCOVER_TRACK_COUNT,
  orderMode: 'random',
  maxArtists: null,
}

function discoverDisabledReason(
  seedMode: SeedMode,
  hasArtist: boolean,
  hasTrack: boolean,
  t: ReturnType<typeof useT>,
): string | null {
  if (seedMode === 'artist' && !hasArtist) {
    return t('discover.needArtist')
  }
  if (seedMode === 'track' && !hasTrack) {
    return t('discover.needTrack')
  }
  return null
}

export function DiscoverPlaylistForm() {
  const t = useT()
  const locale = useLocaleStore((state) => state.locale)
  const genreLabel = useGenreLabel()
  const capabilities = useCapabilities()
  const playlistRun = usePlaylistRun('discover')
  const [seedMode, setSeedMode] = useState<SeedMode>('artist')
  const [artists, setArtists] = useState<Artist[]>([])
  const [tracks, setTracks] = useState<DiscoverTrackSeed[]>([])
  const reuse = useRecipeReuse('discover')
  const [exclusions, setExclusions] = useState<RecipeExclusionsDraft>(emptyExclusions)
  const [targetDurationMinutes, setTargetDurationMinutes] = useState<number | null>(null)
  const [constraintNote, setConstraintNote] = useState<string | null>(null)
  const [maxArtistsClampedTo, setMaxArtistsClampedTo] = useState<number | null>(null)
  const [submittedSeeds, setSubmittedSeeds] = useState<{ id: string; name: string }[]>([])
  const [hydratedKey, setHydratedKey] = useState<string | null>(null)
  const clearDraftRef = useRef<() => void>(() => {})
  const [filters, setFilters] = useState<SelectionFilters>(emptySelectionFilters)
  const [advancedExpanded, setAdvancedExpanded] = useState(false)
  const copiedLink = useCopiedLink()
  const [offeredSeedId, setOfferedSeedId] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const seedPresentation = useSeedPresentation(formRef)
  const seedSearchId = useId()
  const rootErrorId = useId()
  const formId = useId()
  const budgetId = useId()

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_VALUES,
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
    setMaxArtistsClampedTo(null)
    setSubmittedSeeds([])
    setAdvancedExpanded(false)
    form.reset(DEFAULT_VALUES)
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
    setMaxArtistsClampedTo(fitted.clampedTo)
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

  function changeSeedMode(next: SeedMode) {
    seedPresentation.clearAnnouncement()
    setSeedMode(next)
    form.clearErrors('root')
  }

  function selectArtist(next: Artist) {
    seedPresentation.clearAnnouncement()
    setArtists((current) =>
      current.some((artist) => artist.id === next.id) ||
      current.length >= MAX_DISCOVER_ARTIST_SEEDS
        ? current
        : [...current, next],
    )
    form.clearErrors('root')
    playlistRun.dismiss()
  }

  function selectTrack(next: DiscoverTrackSeed) {
    seedPresentation.clearAnnouncement()
    setTracks((current) =>
      current.some((track) => track.id === next.id) ||
      current.length >= MAX_DISCOVER_TRACK_SEEDS
        ? current
        : [...current, next],
    )
    form.clearErrors('root')
    playlistRun.dismiss()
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
    setMaxArtistsClampedTo(null)
  }

  function fitMaxArtistsToSongs(songs: number) {
    const fitted = fitMaxArtists(form.getValues('maxArtists'), songs)
    if (fitted.clampedTo !== null) {
      form.setValue('maxArtists', fitted.value, { shouldDirty: true })
    }
    setMaxArtistsClampedTo(fitted.clampedTo)
  }

  function onSubmit(values: FormValues) {
    if (playlistRun.isActive || playlistRun.busyFeature || !capabilities.isResolved) {
      return
    }
    if (
      reuse.phase !== 'off' &&
      hydratedKey !== `${reuse.userId}:${reuse.reuseId}`
    ) {
      return
    }
    if (seedMode === 'artist' && artists.length === 0) {
      form.setError('root', { message: t('discover.addArtist') })
      return
    }
    if (seedMode === 'track' && tracks.length === 0) {
      form.setError('root', { message: t('discover.addTrack') })
      return
    }

    const requestedMaxArtists = appliedMaxArtists(values.maxArtists, values.targetTrackCount)
    const sharedBase = {
      targetTrackCount: values.targetTrackCount,
      filters,
      popularity: values.popularity,
      orderMode: values.orderMode,
      ...recipeConstraintPayload(exclusions, targetDurationMinutes),
    }
    setSubmittedSeeds(
      (seedMode === 'track' ? tracks : artists).map(({ id, name }) => ({ id, name })),
    )
    let request: GenerateDiscoverRequest
    if (seedMode === 'track' && tracks.length > 0) {
      const [primary, ...others] = tracks
      request = {
        kind: 'discover_track',
        trackId: primary.id,
        track: discoverTrackRequestSeed(primary),
        ...(others.length > 0
          ? { additionalTracks: others.map(discoverTrackRequestSeed) }
          : {}),
        description:
          others.length > 0
            ? buildDiscoverTracksDescription(
                tracks.map((track) => track.name),
                locale,
                t,
              )
            : t('playlist.discoverDescription.track', {
                seed: primary.name,
                artist: primary.artistName,
              }),
        ...sharedBase,
      }
    } else if (artists.length > 0) {
      const [primary, ...others] = artists
      request = {
        kind: 'discover_artist',
        artistId: primary.id,
        artist: {
          id: primary.id,
          name: primary.name,
          imageUrl: primary.imageUrl ?? null,
        },
        ...(others.length > 0
          ? { additionalArtistIds: others.map((artist) => artist.id) }
          : {}),
        description: buildDiscoverArtistDescription(
          artists.map((artist) => artist.name),
          locale,
          t,
        ),
        ...sharedBase,
        ...(requestedMaxArtists === null ? {} : { maxArtists: requestedMaxArtists }),
      }
    } else {
      return
    }

    playlistRun.start({ feature: 'discover', mode: capabilities.mode, request })
  }

  const submit = form.handleSubmit(onSubmit)

  function focusSeedSearch() {
    window.requestAnimationFrame(() =>
      document.getElementById(seedSearchId)?.focus(),
    )
  }

  function focusSettings() {
    window.requestAnimationFrame(() => formRef.current?.focus())
  }

  function adjustAndRecreate() {
    if (
      activeSelectionFilters(supportedSelectionFilters(discoverKind, filters))
        .length > 0
    ) {
      setAdvancedExpanded(true)
    }
    settingsCollapse.expandSettings()
    window.requestAnimationFrame(() => {
      scrollIntoViewRespectingMotion(formRef.current)
      formRef.current?.focus({ preventScroll: true })
    })
  }

  function createAnotherFromResult() {
    dismissResultOffer(playlistRun.result)
    createAnother()
  }

  function createAnother() {
    clearReuseDraft()
    reuse.leave()
    copiedLink.reset()
    focusSettings()
  }

  const formCopy = generationFormCopy(capabilities.mode, 'discover')
  const discoverKind = seedMode === 'artist' ? 'discover_artist' : 'discover_track'
  const { result, progress, failure } = playlistRun
  const submittedMode = playlistRun.run?.spec.mode ?? capabilities.mode
  const workingCopy = generationFormCopy(submittedMode, 'discover')
  const isGenerating = playlistRun.isActive
  const settingsCollapse = useGenerationSettingsCollapse(
    isGenerating,
    result !== null,
  )
  const seedNames = (seedMode === 'track' ? tracks : artists).map((seed) => seed.name)
  const targetTrackCount = form.watch('targetTrackCount')
  const popularity = form.watch('popularity')
  const orderMode = form.watch('orderMode')
  const maxArtists = form.watch('maxArtists')
  const artistLimit =
    seedMode === 'artist' ? appliedMaxArtists(maxArtists, targetTrackCount) : null
  const advancedSummary = useAdvancedSummary(discoverKind, filters, orderMode)
  const resultGeneration = result ? outcomePlaylist(result)?.generation : null
  const settingsSummary = result && resultGeneration
    ? buildRecipeSummary(resultGeneration, outcomeTrackCount(result), t, genreLabel)
    : buildGenerationSummary(
        {
          seedNames,
          filters,
          popularity,
          orderMode,
          trackCount: targetTrackCount,
          maxArtists: artistLimit,
        },
        t,
      )
  let recipeSeeds: DiscoverRecipeSeed[] = []
  if (seedMode === 'artist') {
    recipeSeeds = shownArtists.map((artist) => ({
      id: artist.id,
      kind: 'artist',
      name: artist.name,
      imageUrl: artist.imageUrl,
    }))
  } else {
    recipeSeeds = shownTracks.map((track) => ({
      id: track.id,
      kind: 'track',
      name: track.name,
      imageUrl: track.albumImageUrl,
      credit: formatCreditedArtists(track),
      explicit: track.explicit,
      href: trackSpotifyUrl(track),
    }))
  }

  function placeResultSeed(seed: DiscoverResultSeed) {
    const kind = seed.kind === 'artist' ? 'discover_artist' : 'discover_track'
    setSeedMode(seed.kind)
    if (seed.kind === 'artist') {
      setArtists([seed.artist])
    } else {
      setTracks([seed.track])
    }
    setFilters((current) => supportedSelectionFilters(kind, current))
    setOfferedSeedId(resultSeedId(seed))
    setMaxArtistsClampedTo(null)
    form.clearErrors('root')
    settingsCollapse.expandSettings()
  }

  function selectFromResult(seed: DiscoverResultSeed) {
    placeResultSeed(seed)
    seedPresentation.present(
      t('discoverFrom.seedChanged', { seed: resultSeedName(seed) }),
      result !== null,
    )
  }

  function arriveFromResult({ seed, carry }: DiscoverSeedArrival) {
    const kind = seed.kind === 'artist' ? 'discover_artist' : 'discover_track'
    const carried = supportedSelectionFilters(kind, carry.filters)
    placeResultSeed(seed)
    setFilters(carried)
    setAdvancedExpanded(activeSelectionFilters(carried).length > 0)
    form.reset({
      ...DEFAULT_VALUES,
      popularity: carry.popularity ?? DEFAULT_VALUES.popularity,
      orderMode: carry.orderMode ?? DEFAULT_VALUES.orderMode,
    })
    seedPresentation.present(
      t('discoverFrom.seedReady', { seed: resultSeedName(seed) }),
      result !== null,
    )
  }

  const seedOrigin = useDiscoverSeedArrival(arriveFromResult)

  const requestedTrackCount = result ? outcomeFillRequestCount(result) : 0
  let resultSeedIds: string[] | null = null
  if (resultGeneration?.kind === 'discover_artist') {
    resultSeedIds = discoverArtistSeeds(resultGeneration).map((seed) => seed.id)
  } else if (resultGeneration?.kind === 'discover_track') {
    resultSeedIds = discoverTrackSeeds(resultGeneration).map((seed) => seed.id)
  }
  const omittedNames = resultSeedIds
    ? omittedSeedNames(submittedSeeds, resultSeedIds)
    : []
  const resultDuration =
    resultGeneration &&
    resultGeneration.targetDurationMinutes !== null &&
    resultGeneration.targetDurationMinutes > 0
      ? resultGeneration.targetDurationMinutes
      : null
  const recipeKey =
    reuse.userId && reuse.reuseId ? `${reuse.userId}:${reuse.reuseId}` : null
  const formReady = reuse.phase === 'off' || (recipeKey !== null && hydratedKey === recipeKey)
  const statusPhase =
    reuse.phase === 'error' ? 'error' : reuse.phase === 'unavailable' ? 'unavailable' : 'loading'
  const failureView = runFailureView(failure, t, 'discover.failed', 'discover')
  const rootError = form.formState.errors.root?.message ?? null
  let disabledReason: string | null = t('common.loading')
  if (capabilities.isResolved) {
    disabledReason = playlistRun.busyFeature
      ? t(PLAYLIST_RUN_COPY[playlistRun.busyFeature].busy)
      : discoverDisabledReason(seedMode, artists.length > 0, tracks.length > 0, t)
  }

  const recipe = (
    <DiscoverRecipePanel
      seeds={recipeSeeds}
      kind={discoverKind}
      filters={filters}
      popularity={popularity}
      orderMode={orderMode}
      songs={targetTrackCount}
      maxArtists={
        seedMode === 'artist' ? effectiveMaxArtists(maxArtists, targetTrackCount) : null
      }
      budgetId={budgetId}
    >
      <GenerationSubmitBar
        formId={formId}
        isGenerating={isGenerating}
        disabledReason={disabledReason}
        error={rootError}
        errorId={rootErrorId}
        idleLabel={result ? t(formCopy.generateNew) : t(formCopy.generate)}
        busyLabel={t(formCopy.generating)}
        describedBy={budgetId}
        icon={Compass}
      />
    </DiscoverRecipePanel>
  )

  return (
    <PageContainer>
      <div className="space-y-3">
        <DiscoverBackLink origin={seedOrigin} />
        <PageHeader
          title={t('discover.title')}
          description={t('discover.subtitle')}
          headingRef={seedPresentation.headingRef}
        />
        <p aria-live="polite" aria-atomic="true" className="sr-only">
          {seedPresentation.announcement}
        </p>
      </div>

      <div className="space-y-6">
        <div
          ref={settingsCollapse.resultPanelRef}
          tabIndex={-1}
          className="scroll-mt-24 outline-none empty:hidden"
        >
          <ResumePreviewOffer feature="discover" />
          <RecipeOutcomeNotes
            omittedNames={omittedNames}
            durationMinutes={resultDuration}
          />
          <DiscoverFromResultProvider
            source={runResultSource(playlistRun.run)}
            onSamePage={selectFromResult}
          >
            <GenerationResultPanel
              mode={submittedMode}
              isGenerating={isGenerating}
              result={result}
              progress={progress}
              failure={failureView}
              requestedTrackCount={requestedTrackCount}
              workingTitleKey={workingCopy.workingTitle}
              workingHintKey={workingCopy.workingHint}
              requestStarted={playlistRun.isActive}
              preparedTransfer={playlistRun.preparedTransfer}
              onTransferPrepared={playlistRun.attachTransfer}
              editing={
                playlistRun.curation
                  ? {
                      curation: playlistRun.curation,
                      canEdit: playlistRun.canEditTracks,
                      onChange: playlistRun.setCuration,
                    }
                  : null
              }
              spotify={
                playlistRun.spotifySession && playlistRun.run
                  ? {
                      session: playlistRun.spotifySession,
                      actions: playlistRun.spotifyActions,
                      focusOnArrival: !playlistRun.run.seen,
                    }
                  : null
              }
              copied={copiedLink.copied}
              onCopy={(url) => void copiedLink.copy(url)}
              onRetry={() => void playlistRun.rerun()}
              onAdjust={adjustAndRecreate}
              onCreateAnother={createAnotherFromResult}
            />
          </DiscoverFromResultProvider>
        </div>

        <GenerationSettingsCollapse
          active={settingsCollapse.isActive}
          collapsed={settingsCollapse.collapsed}
          onToggle={settingsCollapse.toggleSettings}
          summary={settingsSummary}
          note={recreateNote(result, playlistRun.spotifySession, t)}
        >
          <GenerationWorkspace
            aside={!formReady || settingsCollapse.collapsed ? null : recipe}
          >
            {formReady ? null : (
              <RecipeReuseStatus
                phase={statusPhase}
                onLeave={createAnother}
                onRetry={reuse.retry}
              />
            )}
            {formReady && reuse.phase === 'ready' ? (
              <RecipeReuseBanner onLeave={createAnother} />
            ) : null}
            {formReady ? (
            <form
              id={formId}
              ref={formRef}
              tabIndex={-1}
              onSubmit={(event) => void submit(event)}
              className="scroll-mt-24 outline-none"
            >
              <fieldset
                disabled={isGenerating}
                className={panelVariants({ className: 'min-w-0 space-y-6 p-5 sm:p-6' })}
              >
                <SegmentedControl
                  label={t('discover.stepSeed')}
                  value={seedMode}
                  options={[
                    { value: 'artist', label: t('discover.modeArtist') },
                    { value: 'track', label: t('discover.modeTrack') },
                  ]}
                  onChange={changeSeedMode}
                />

                <DiscoverSeedField
                  seedMode={seedMode}
                  artists={shownArtists}
                  tracks={shownTracks}
                  seedSearchId={seedSearchId}
                  seedErrorId={rootError ? rootErrorId : undefined}
                  chipRef={seedPresentation.chipRef}
                  onSelectArtist={selectArtist}
                  onSelectTrack={selectTrack}
                  onRemoveArtist={(id) => {
                    setArtists((current) => current.filter((artist) => artist.id !== id))
                    focusSeedSearch()
                  }}
                  onClearArtists={() => {
                    setArtists([])
                    focusSeedSearch()
                  }}
                  onRemoveTrack={(id) => {
                    setTracks((current) => current.filter((track) => track.id !== id))
                    focusSeedSearch()
                  }}
                  onClearTracks={() => {
                    setTracks([])
                    focusSeedSearch()
                  }}
                  t={t}
                />

                <div className="space-y-6 border-t border-divider pt-6">
                  <FamiliarityControl control={form.control} />
                  <Controller
                    control={form.control}
                    name="targetTrackCount"
                    render={({ field }) => (
                      <div>
                        <RangeSlider
                          id="discoverTargetTrackCount"
                          label={t('discover.stepDetails')}
                          min={MIN_DISCOVER_TRACKS}
                          max={MAX_TRACKS}
                          value={field.value}
                          valueText={formatSongCount(field.value, t)}
                          onChange={(next) => {
                            chooseExplicitSize()
                            field.onChange(next)
                            fitMaxArtistsToSongs(next)
                          }}
                          onBlur={field.onBlur}
                        />
                      </div>
                    )}
                  />
                  {seedMode === 'artist' ? (
                    <DiscoverMaxArtistsControl
                      value={maxArtists}
                      songs={targetTrackCount}
                      clampedTo={maxArtistsClampedTo}
                      onChange={changeMaxArtists}
                    />
                  ) : null}
                </div>

                <RecipeDurationControl
                  minutes={targetDurationMinutes}
                  note={constraintNote}
                  onUseSongCount={chooseExplicitSize}
                />
                <RecipeExclusionList
                  exclusions={exclusions}
                  onRemoveArtist={(name) =>
                    setExclusions((current) => ({
                      ...current,
                      artists: current.artists.filter((artistName) => artistName !== name),
                    }))
                  }
                  onRemoveTrack={(title, artistName) =>
                    setExclusions((current) => ({
                      ...current,
                      tracks: current.tracks.filter(
                        (item) => item.title !== title || item.artist !== artistName,
                      ),
                    }))
                  }
                />

                <AdvancedOptions
                  expanded={advancedExpanded}
                  onToggle={() => setAdvancedExpanded((expanded) => !expanded)}
                  summary={advancedSummary}
                >
                  <OrderControl control={form.control} />
                  <ResultFilterFields
                    kind={discoverKind}
                    filters={filters}
                    onChange={setFilters}
                  />
                </AdvancedOptions>
              </fieldset>
            </form>
            ) : null}
          </GenerationWorkspace>
        </GenerationSettingsCollapse>
      </div>

      <ReplacePreviewDialog
        replaced={playlistRun.pendingReplacement}
        onConfirm={playlistRun.confirmReplacement}
        onCancel={playlistRun.cancelReplacement}
      />
    </PageContainer>
  )
}
