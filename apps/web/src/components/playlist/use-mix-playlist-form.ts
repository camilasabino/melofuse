import { useRef } from 'react'
import { activeSelectionFilters, supportedSelectionFilters } from '@melofuse/contracts'
import { useGenreLabel } from '@/components/genres/genre-labels'
import {
  buildGenerationSummary,
  buildRecipeSummary,
  recreateNote,
} from '@/components/playlist/generation-options'
import { runFailureView } from '@/components/playlist/generation-result-helpers'
import {
  buildMixRequest,
  mixDisabledReason,
  mixValidationError,
  type MixFormValues,
} from '@/components/playlist/mix-form-model'
import {
  generationFormCopy,
  PLAYLIST_RUN_COPY,
} from '@/components/playlist/playlist-run-copy'
import { useAdvancedSummary } from '@/components/playlist/use-advanced-summary'
import { useMixDraft } from '@/components/playlist/use-mix-draft'
import { useCapabilities } from '@/hooks/use-capabilities'
import { useCopiedLink } from '@/hooks/use-generation-feedback'
import { useGenerationSettingsCollapse } from '@/hooks/use-generation-settings-collapse'
import { usePlaylistRun } from '@/hooks/use-playlist-run'
import { useIsWaiting } from '@/hooks/use-retry-wait'
import { useT } from '@/i18n/use-t'
import { outcomePlaylist, outcomeTrackCount } from '@/lib/playlist-generation'
import { buildDefaultPlaylistDescription } from '@/lib/playlist-name'
import { omittedSeedNames, recipeConstraintPayload } from '@/lib/recipe-reuse'
import { interruptionRetryAt } from '@/lib/spotify-preview-interruption'
import { dismissResultOffer } from '@/lib/spotify-preview-offer'

export function useMixPlaylistForm() {
  const t = useT()
  const capabilities = useCapabilities()
  const playlistRun = usePlaylistRun('mix')
  const draft = useMixDraft()
  const { form, mode, artists, genres, filters, popularity, orderMode } = draft
  const genreLabel = useGenreLabel()
  const copiedLink = useCopiedLink()
  const formRef = useRef<HTMLFormElement>(null)

  function onSubmit(values: MixFormValues) {
    if (playlistRun.isActive || playlistRun.busyFeature || !capabilities.isResolved) {
      return
    }
    if (draft.recipePending) {
      return
    }

    const validationMessage = mixValidationError(
      mode,
      artists.length,
      genres.length,
      t,
    )
    if (validationMessage) {
      form.setError('root', { message: validationMessage })
      return
    }

    draft.setSubmittedSeeds(
      (mode === 'artists' ? artists : genres).map(({ id, name }) => ({ id, name })),
    )
    const request = buildMixRequest({
      mode,
      artists,
      genres,
      filters,
      values,
      name: draft.playlistName,
      description: buildDefaultPlaylistDescription(seedNames, t),
      constraints: recipeConstraintPayload(draft.exclusions, draft.duration.minutes),
    })

    playlistRun.start({ feature: 'mix', mode: capabilities.mode, request })
  }

  const submit = form.handleSubmit(onSubmit)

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
      activeSelectionFilters(supportedSelectionFilters(mixKind, filters)).length > 0
    ) {
      draft.setAdvancedExpanded(true)
    }
    settingsCollapse.expandSettings()
    focusSettings()
  }

  function createAnotherFromResult() {
    dismissResultOffer(playlistRun.result)
    createAnother()
  }

  function createAnother() {
    draft.clearDraft()
    draft.leaveReuse()
    copiedLink.reset()
    draft.paste.resetResolution()
    focusSettings()
  }

  const formCopy = generationFormCopy(capabilities.mode, 'mix')
  const seedNames =
    mode === 'artists' ? artists.map((a) => a.name) : genres.map(genreLabel)
  const mixKind: 'artist_mix' | 'genre_mix' = mode === 'artists' ? 'artist_mix' : 'genre_mix'
  const { result, failure } = playlistRun
  const waitingToRegenerate = useIsWaiting(
    mode === 'artists' && capabilities.mode === 'spotify' && result?.mode === 'spotify'
      ? interruptionRetryAt(result.preview.interruption)
      : null,
  )
  const submittedMode = playlistRun.run?.spec.mode ?? capabilities.mode
  const isGenerating = playlistRun.isActive
  const settingsCollapse = useGenerationSettingsCollapse(
    isGenerating,
    result !== null,
  )
  const advancedSummary = useAdvancedSummary(mixKind, filters, orderMode)
  const resultGeneration = result ? outcomePlaylist(result)?.generation : null
  const settingsSummary =
    result && resultGeneration
      ? buildRecipeSummary(resultGeneration, outcomeTrackCount(result), t, genreLabel)
      : buildGenerationSummary(
          {
            seedNames,
            filters: supportedSelectionFilters(mixKind, filters),
            popularity,
            orderMode,
            trackCount: draft.songs,
          },
          t,
        )
  const omittedNames =
    resultGeneration &&
    (resultGeneration.kind === 'artist_mix' || resultGeneration.kind === 'genre_mix')
      ? omittedSeedNames(
          draft.submittedSeeds,
          resultGeneration.seeds.map((seed) => seed.id),
        )
      : []
  const resultDuration =
    resultGeneration &&
    resultGeneration.targetDurationMinutes !== null &&
    resultGeneration.targetDurationMinutes > 0
      ? resultGeneration.targetDurationMinutes
      : null
  const failureView = runFailureView(failure, t, 'create.failed', 'mix')
  const rootError = form.formState.errors.root?.message ?? null
  let disabledReason: string | null = t('common.loading')
  if (capabilities.isResolved) {
    disabledReason = playlistRun.busyFeature
      ? t(PLAYLIST_RUN_COPY[playlistRun.busyFeature].busy)
      : waitingToRegenerate
        ? t('errors.spotifyLimit.unknown')
        : mixDisabledReason(mode, artists.length, genres.length, t)
  }

  return {
    ...draft,
    formRef,
    submit,
    playlistRun,
    copiedLink,
    settingsCollapse,
    isGenerating,
    submittedMode,
    mixKind,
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
