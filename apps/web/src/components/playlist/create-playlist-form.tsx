import { useId } from 'react'
import { Controller, type Control } from 'react-hook-form'
import { Blend } from 'lucide-react'
import { AdvancedOptions } from '@/components/playlist/generation-advanced'
import {
  FamiliarityControl,
  GenerationSettingsCollapse,
  GenerationSubmitBar,
  GenerationWorkspace,
  OrderControl,
} from '@/components/playlist/generation-form-shared'
import { GenerationRunResult } from '@/components/playlist/generation-run-result'
import type { MixFormValues } from '@/components/playlist/mix-form-model'
import { MixRecipePanel } from '@/components/playlist/mix-recipe-panel'
import {
  MixArtistSource,
  MixGenreSource,
} from '@/components/playlist/mix-seed-sources'
import {
  RecipeDurationControl,
  RecipeExclusionList,
  RecipeReuseBanner,
  RecipeReuseStatus,
  UnavailableGenreList,
} from '@/components/playlist/recipe-reuse-panel'
import { ReplacePreviewDialog } from '@/components/playlist/replace-preview-dialog'
import { ResultFilterFields } from '@/components/playlist/result-filter-fields'
import { useMixPlaylistForm } from '@/components/playlist/use-mix-playlist-form'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
import { panelVariants } from '@/components/ui/panel-styles'
import { RangeSlider } from '@/components/ui/range-slider'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useT } from '@/i18n/use-t'
import { formatSongCount } from '@/lib/song-count'

type MixForm = ReturnType<typeof useMixPlaylistForm>

export function MixPlaylistForm() {
  const t = useT()
  const mix = useMixPlaylistForm()
  const { formRef, playlistRun, settingsCollapse, isGenerating, rootError } = mix
  const formId = useId()
  const budgetId = useId()
  const rootErrorId = useId()
  const ready = mix.reuseStatus === null

  const recipe = (
    <MixRecipePanel
      source={
        mix.mode === 'artists'
          ? { mode: mix.mode, artists: mix.shownArtists }
          : { mode: mix.mode, genres: mix.genres }
      }
      filters={mix.filters}
      popularity={mix.popularity}
      orderMode={mix.orderMode}
      songs={mix.songs}
      tracksPerSource={mix.tracksPerSource}
      budgetId={budgetId}
    >
      <GenerationSubmitBar
        formId={formId}
        isGenerating={isGenerating}
        disabledReason={mix.disabledReason}
        error={rootError}
        errorId={rootErrorId}
        idleLabel={mix.submitLabel}
        busyLabel={mix.busyLabel}
        describedBy={budgetId}
        docked={!settingsCollapse.isActive}
        icon={Blend}
      />
    </MixRecipePanel>
  )

  return (
    <PageContainer className="max-sm:space-y-5">
      <PageHeader
        way="mix"
        title={t('create.title')}
        description={settingsCollapse.collapsed ? undefined : t('create.subtitle')}
      />

      <GenerationWorkspace aside={!ready || settingsCollapse.collapsed ? null : recipe}>
        <GenerationRunResult
          feature="mix"
          mode={mix.submittedMode}
          playlistRun={playlistRun}
          copiedLink={mix.copiedLink}
          regionRef={settingsCollapse.resultPanelRef}
          failure={mix.failureView}
          seedNames={mix.seedNames}
          omittedNames={mix.omittedNames}
          durationMinutes={mix.resultDuration}
          onCancel={mix.cancelGeneration}
          onAdjust={mix.adjustAndRecreate}
          onCreateAnother={mix.createAnotherFromResult}
        />

        <GenerationSettingsCollapse
          active={settingsCollapse.isActive}
          collapsed={settingsCollapse.collapsed}
          onToggle={settingsCollapse.toggleSettings}
          summary={mix.settingsSummary}
          note={mix.settingsNote}
        >
          {mix.reuseStatus ? (
            <RecipeReuseStatus
              phase={mix.reuseStatus}
              onLeave={mix.createAnother}
              onRetry={mix.retryReuse}
            />
          ) : null}
          {mix.showReuseBanner ? (
            <RecipeReuseBanner onLeave={mix.createAnother} />
          ) : null}
          {ready ? (
            <form
              id={formId}
              ref={formRef}
              tabIndex={-1}
              onSubmit={(event) => void mix.submit(event)}
              className="outline-none"
            >
              <fieldset
                disabled={isGenerating}
                className={panelVariants({
                  className: 'min-w-0 space-y-6 p-5 sm:p-6',
                })}
              >
                <MixSeedFields mix={mix} seedErrorId={rootError ? rootErrorId : undefined} />
                <MixSizeFields mix={mix} />
                <RecipeExclusionList
                  exclusions={mix.exclusions}
                  onRemoveArtist={mix.removeExcludedArtist}
                  onRemoveTrack={mix.removeExcludedTrack}
                />
                <AdvancedOptions
                  expanded={mix.advancedExpanded}
                  onToggle={mix.toggleAdvanced}
                  summary={mix.advancedSummary}
                >
                  <OrderControl control={mix.form.control} />
                  <ResultFilterFields
                    kind={mix.mixKind}
                    filters={mix.filters}
                    onChange={mix.setFilters}
                  />
                </AdvancedOptions>
              </fieldset>
            </form>
          ) : null}
        </GenerationSettingsCollapse>
      </GenerationWorkspace>

      <ReplacePreviewDialog
        replaced={playlistRun.pendingReplacement}
        onConfirm={playlistRun.confirmReplacement}
        onCancel={playlistRun.cancelReplacement}
      />
    </PageContainer>
  )
}

function MixSeedFields({
  mix,
  seedErrorId,
}: Readonly<{ mix: MixForm; seedErrorId: string | undefined }>) {
  const t = useT()
  const artistSearchId = useId()
  const pasteId = useId()
  const pasteRegionId = useId()
  const pasteHintId = useId()
  const pasteErrorId = useId()
  const { paste } = mix

  return (
    <>
      <SegmentedControl
        label={t('create.stepSource')}
        value={mix.mode}
        options={[
          { value: 'artists', label: t('create.modeArtists') },
          { value: 'genres', label: t('create.modeGenres') },
        ]}
        onChange={mix.changeMode}
      />

      {mix.mode === 'artists' ? (
        <MixArtistSource
          artists={mix.shownArtists}
          artistSearchId={artistSearchId}
          seedErrorId={seedErrorId}
          selectedIds={mix.selectedIds}
          onAddArtist={mix.addArtist}
          onRemoveArtist={mix.removeArtist}
          onClearArtists={mix.clearArtists}
          pasteOpen={paste.open}
          onTogglePaste={paste.toggle}
          pasteId={pasteId}
          pasteRegionId={pasteRegionId}
          pasteHintId={pasteHintId}
          pasteErrorId={pasteErrorId}
          pasteList={paste.text}
          onPasteChange={paste.setText}
          onResolve={paste.resolve}
          resolvePending={paste.pending}
          resolveError={paste.error}
          suggestionsEnabled={mix.suggestionsEnabled}
          t={t}
        />
      ) : (
        <>
          <UnavailableGenreList
            genres={mix.unavailableGenres}
            onRemove={mix.removeUnavailableGenre}
          />
          <MixGenreSource
            genres={mix.genres}
            seedErrorId={seedErrorId}
            onToggleGenre={mix.toggleGenre}
            onRemoveGenre={mix.removeGenre}
            onClearGenres={mix.clearGenres}
            t={t}
          />
        </>
      )}
    </>
  )
}

function MixSizeFields({ mix }: Readonly<{ mix: MixForm }>) {
  const t = useT()

  return (
    <div className="space-y-6 border-t border-divider pt-6">
      <FamiliarityControl control={mix.form.control} />
      <RecipeDurationControl
        minutes={mix.duration.minutes}
        note={mix.duration.note}
        onUseSongCount={mix.chooseExplicitSize}
      />
      {mix.mode === 'artists' ? (
        <TracksPerSeedField
          name="tracksPerArtist"
          label={t('create.tracksPerArtist')}
          hint={t('create.tracksMaxPerArtist', { max: mix.artistTracks.max })}
          tracks={mix.artistTracks}
          control={mix.form.control}
          onExplicitSize={mix.chooseExplicitSize}
        />
      ) : (
        <TracksPerSeedField
          name="tracksPerGenre"
          label={t('create.tracksPerGenre')}
          hint={t('create.tracksMaxPerGenre', { max: mix.genreTracks.max })}
          tracks={mix.genreTracks}
          control={mix.form.control}
          onExplicitSize={mix.chooseExplicitSize}
        />
      )}
    </div>
  )
}

function TracksPerSeedField({
  name,
  label,
  hint,
  tracks,
  control,
  onExplicitSize,
}: Readonly<{
  name: 'tracksPerArtist' | 'tracksPerGenre'
  label: string
  hint: string
  tracks: MixForm['artistTracks']
  control: Control<MixFormValues>
  onExplicitSize: () => void
}>) {
  const t = useT()

  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <RangeSlider
          id={name}
          label={label}
          hint={hint}
          min={1}
          max={tracks.max}
          value={field.value}
          valueText={formatSongCount(tracks.count, t)}
          adjustment={tracks.adjustment}
          onChange={(next) => {
            tracks.clearAdjustment()
            onExplicitSize()
            field.onChange(next)
          }}
          onBlur={field.onBlur}
        />
      )}
    />
  )
}
