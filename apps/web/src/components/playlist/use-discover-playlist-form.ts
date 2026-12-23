import { useId, useRef } from 'react'
import {
  activeSelectionFilters,
  discoverArtistSeeds,
  discoverTrackSeeds,
  supportedSelectionFilters,
} from '@melofuse/contracts'
import { useGenreLabel } from '@/components/genres/genre-labels'
import {
  buildDiscoverRequest,
  discoverDisabledReason,
  type DiscoverFormValues,
} from '@/components/playlist/discover-form-model'
import {
  appliedMaxArtists,
  effectiveMaxArtists,
} from '@/components/playlist/discover-max-artists'
import type { DiscoverRecipeSeed } from '@/components/playlist/discover-recipe-panel'
import type { DiscoverSeedMode } from '@/components/playlist/discover-seed-field'
import {
  resultSeedName,
  type DiscoverResultSeed,
  type DiscoverSeedArrival,
} from '@/components/playlist/discover-seed-handoff'
import {
  buildGenerationSummary,
  buildRecipeSummary,
  recreateNote,
} from '@/components/playlist/generation-options'
import { runFailureView } from '@/components/playlist/generation-result-helpers'
import {
  generationFormCopy,
  PLAYLIST_RUN_COPY,
} from '@/components/playlist/playlist-run-copy'
import { useAdvancedSummary } from '@/components/playlist/use-advanced-summary'
import { useDiscoverDraft } from '@/components/playlist/use-discover-draft'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useDiscoverSeedArrival } from '@/hooks/use-discover-seed-arrival'
import { useCopiedLink } from '@/hooks/use-generation-feedback'
import {
  scrollIntoViewRespectingMotion,
  useGenerationSettingsCollapse,
} from '@/hooks/use-generation-settings-collapse'
import { usePlaylistRun } from '@/hooks/use-playlist-run'
import { useSeedPresentation } from '@/hooks/use-seed-presentation'
import { useLocaleStore } from '@/i18n/use-locale'
import { useT } from '@/i18n/use-t'
import type { Artist } from '@/lib/api'
import { outcomePlaylist, outcomeTrackCount } from '@/lib/playlist-generation'
import {
  omittedSeedNames,
  recipeConstraintPayload,
  type DiscoverTrackSeed,
} from '@/lib/recipe-reuse'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { dismissResultOffer } from '@/lib/spotify-preview-offer'
import { formatCreditedArtists } from '@/lib/utils'

function discoverRecipeSeeds(
  seedMode: DiscoverSeedMode,
  artists: readonly Artist[],
  tracks: readonly DiscoverTrackSeed[],
): DiscoverRecipeSeed[] {
  if (seedMode === 'artist') {
    return artists.map((artist) => ({
      id: artist.id,
      kind: 'artist',
      name: artist.name,
      imageUrl: artist.imageUrl,
    }))
  }
  return tracks.map((track) => ({
    id: track.id,
    kind: 'track',
    name: track.name,
    imageUrl: track.albumImageUrl,
    credit: formatCreditedArtists(track),
    explicit: track.explicit,
    href: trackSpotifyUrl(track),
  }))
}

export function useDiscoverPlaylistForm() {
  const t = useT()
  const locale = useLocaleStore((state) => state.locale)
  const genreLabel = useGenreLabel()
  const capabilities = useCapabilities()
  const playlistRun = usePlaylistRun('discover')
  const copiedLink = useCopiedLink()
  const formRef = useRef<HTMLFormElement>(null)
  const seedPresentation = useSeedPresentation(formRef)
  const seedSearchId = useId()
  const draft = useDiscoverDraft()
  const { form, seedMode, artists, tracks, shownArtists, shownTracks, filters } = draft
  const { popularity, orderMode, targetTrackCount, maxArtists } = draft

  function changeSeedMode(next: DiscoverSeedMode) {
    seedPresentation.clearAnnouncement()
    draft.changeSeedMode(next)
  }

  function selectArtist(next: Artist) {
    seedPresentation.clearAnnouncement()
    draft.addArtist(next)
    playlistRun.dismiss()
  }

  function selectTrack(next: DiscoverTrackSeed) {
    seedPresentation.clearAnnouncement()
    draft.addTrack(next)
    playlistRun.dismiss()
  }

  function onSubmit(values: DiscoverFormValues) {
    if (playlistRun.isActive || playlistRun.busyFeature || !capabilities.isResolved) {
      return
    }
    if (draft.recipePending) {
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

    draft.setSubmittedSeeds(
      (seedMode === 'track' ? tracks : artists).map(({ id, name }) => ({
        id,
        name,
      })),
    )
    const request = buildDiscoverRequest({
      seedMode,
      artists,
      tracks,
      filters,
      values,
      constraints: recipeConstraintPayload(draft.exclusions, draft.duration.minutes),
      locale,
      t,
    })
    if (!request) {
      return
    }

    playlistRun.start({
      feature: 'discover',
      mode: capabilities.mode,
      request,
    })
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

  function cancelGeneration() {
    if (playlistRun.cancel() === 'restored') {
      settingsCollapse.resultPanelRef.current?.focus()
      return
    }
    focusSettings()
  }

  function adjustAndRecreate() {
    if (
      activeSelectionFilters(supportedSelectionFilters(discoverKind, filters))
        .length > 0
    ) {
      draft.setAdvancedExpanded(true)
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
    draft.clearDraft()
    draft.leaveReuse()
    copiedLink.reset()
    focusSettings()
  }

  const formCopy = generationFormCopy(capabilities.mode, 'discover')
  const discoverKind: 'discover_artist' | 'discover_track' =
    seedMode === 'artist' ? 'discover_artist' : 'discover_track'
  const { result, failure } = playlistRun
  const submittedMode = playlistRun.run?.spec.mode ?? capabilities.mode
  const isGenerating = playlistRun.isActive
  const settingsCollapse = useGenerationSettingsCollapse(
    isGenerating,
    result !== null,
  )
  const seedNames = (seedMode === 'track' ? tracks : artists).map((seed) => seed.name)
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
  const recipeSeeds = discoverRecipeSeeds(seedMode, shownArtists, shownTracks)

  function selectFromResult(seed: DiscoverResultSeed) {
    draft.placeSeed(seed)
    settingsCollapse.expandSettings()
    seedPresentation.present(
      t('discoverFrom.seedChanged', { seed: resultSeedName(seed) }),
      result !== null,
    )
  }

  function arriveFromResult(arrival: DiscoverSeedArrival) {
    draft.placeSeedWithSettings(arrival)
    settingsCollapse.expandSettings()
    seedPresentation.present(
      t('discoverFrom.seedReady', { seed: resultSeedName(arrival.seed) }),
      result !== null,
    )
  }

  const seedOrigin = useDiscoverSeedArrival(arriveFromResult)

  let resultSeedIds: string[] | null = null
  if (resultGeneration?.kind === 'discover_artist') {
    resultSeedIds = discoverArtistSeeds(resultGeneration).map((seed) => seed.id)
  } else if (resultGeneration?.kind === 'discover_track') {
    resultSeedIds = discoverTrackSeeds(resultGeneration).map((seed) => seed.id)
  }
  const omittedNames = resultSeedIds
    ? omittedSeedNames(draft.submittedSeeds, resultSeedIds)
    : []
  const resultDuration =
    resultGeneration &&
    resultGeneration.targetDurationMinutes !== null &&
    resultGeneration.targetDurationMinutes > 0
      ? resultGeneration.targetDurationMinutes
      : null
  const failureView = runFailureView(failure, t, 'discover.failed', 'discover')
  const rootError = form.formState.errors.root?.message ?? null
  let disabledReason: string | null = t('common.loading')
  if (capabilities.isResolved) {
    disabledReason = playlistRun.busyFeature
      ? t(PLAYLIST_RUN_COPY[playlistRun.busyFeature].busy)
      : discoverDisabledReason(seedMode, artists.length > 0, tracks.length > 0, t)
  }

  return {
    ...draft,
    changeSeedMode,
    selectArtist,
    selectTrack,
    removeArtist: (id: string) => {
      draft.removeArtist(id)
      focusSeedSearch()
    },
    clearArtists: () => {
      draft.clearArtists()
      focusSeedSearch()
    },
    removeTrack: (id: string) => {
      draft.removeTrack(id)
      focusSeedSearch()
    },
    clearTracks: () => {
      draft.clearTracks()
      focusSeedSearch()
    },
    formRef,
    submit,
    playlistRun,
    copiedLink,
    settingsCollapse,
    seedPresentation,
    seedOrigin,
    seedSearchId,
    selectFromResult,
    isGenerating,
    submittedMode,
    discoverKind,
    recipeSeeds,
    recipeMaxArtists:
      seedMode === 'artist' ? effectiveMaxArtists(maxArtists, targetTrackCount) : null,
    toggleAdvanced: () => draft.setAdvancedExpanded((expanded) => !expanded),
    advancedSummary,
    seedNames,
    settingsSummary,
    settingsNote: recreateNote(result, playlistRun.spotifySession, t),
    omittedNames,
    resultDuration,
    failureView,
    rootError,
    disabledReason,
    submitLabel: t(result ? formCopy.generateNew : formCopy.generate),
    busyLabel: t(formCopy.generating),
    cancelGeneration,
    adjustAndRecreate,
    createAnother,
    createAnotherFromResult,
  }
}
