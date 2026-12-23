import { useId } from 'react'
import { Controller } from 'react-hook-form'
import { Compass } from 'lucide-react'
import { MAX_TRACKS, MIN_DISCOVER_TRACKS } from '@melofuse/contracts'
import { DiscoverBackLink } from '@/components/playlist/discover-back-link'
import { DiscoverMaxArtistsControl } from '@/components/playlist/discover-max-artists-control'
import { DiscoverRecipePanel } from '@/components/playlist/discover-recipe-panel'
import { DiscoverSeedField } from '@/components/playlist/discover-seed-field'
import { AdvancedOptions } from '@/components/playlist/generation-advanced'
import {
  FamiliarityControl,
  GenerationSettingsCollapse,
  GenerationSubmitBar,
  GenerationWorkspace,
  OrderControl,
} from '@/components/playlist/generation-form-shared'
import { GenerationRunResult } from '@/components/playlist/generation-run-result'
import {
  RecipeDurationControl,
  RecipeExclusionList,
  RecipeReuseBanner,
  RecipeReuseStatus,
} from '@/components/playlist/recipe-reuse-panel'
import { ReplacePreviewDialog } from '@/components/playlist/replace-preview-dialog'
import { ResultFilterFields } from '@/components/playlist/result-filter-fields'
import { useDiscoverPlaylistForm } from '@/components/playlist/use-discover-playlist-form'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
import { panelVariants } from '@/components/ui/panel-styles'
import { RangeSlider } from '@/components/ui/range-slider'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useT } from '@/i18n/use-t'
import { formatSongCount } from '@/lib/song-count'

type DiscoverForm = ReturnType<typeof useDiscoverPlaylistForm>

export function DiscoverPlaylistForm() {
  const t = useT()
  const discover = useDiscoverPlaylistForm()
  const { formRef, playlistRun, settingsCollapse, seedPresentation, rootError } = discover
  const { isGenerating } = discover
  const formId = useId()
  const budgetId = useId()
  const rootErrorId = useId()
  const ready = discover.reuseStatus === null

  const recipe = (
    <DiscoverRecipePanel
      seeds={discover.recipeSeeds}
      kind={discover.discoverKind}
      filters={discover.filters}
      popularity={discover.popularity}
      orderMode={discover.orderMode}
      songs={discover.targetTrackCount}
      maxArtists={discover.recipeMaxArtists}
      budgetId={budgetId}
    >
      <GenerationSubmitBar
        formId={formId}
        isGenerating={isGenerating}
        disabledReason={discover.disabledReason}
        error={rootError}
        errorId={rootErrorId}
        idleLabel={discover.submitLabel}
        busyLabel={discover.busyLabel}
        describedBy={budgetId}
        docked={!settingsCollapse.isActive}
        icon={Compass}
      />
    </DiscoverRecipePanel>
  )

  return (
    <PageContainer className="max-sm:space-y-5">
      <div className="space-y-3">
        <DiscoverBackLink origin={discover.seedOrigin} />
        <PageHeader
          way="discover"
          title={t('discover.title')}
          description={settingsCollapse.collapsed ? undefined : t('discover.subtitle')}
          headingRef={seedPresentation.headingRef}
        />
        <p aria-live="polite" aria-atomic="true" className="sr-only">
          {seedPresentation.announcement}
        </p>
      </div>

      <div className="space-y-6">
        <GenerationRunResult
          feature="discover"
          mode={discover.submittedMode}
          playlistRun={playlistRun}
          copiedLink={discover.copiedLink}
          regionRef={settingsCollapse.resultPanelRef}
          failure={discover.failureView}
          seedNames={discover.seedNames}
          omittedNames={discover.omittedNames}
          durationMinutes={discover.resultDuration}
          onDiscoverSamePage={discover.selectFromResult}
          onCancel={discover.cancelGeneration}
          onAdjust={discover.adjustAndRecreate}
          onCreateAnother={discover.createAnotherFromResult}
        />

        <GenerationSettingsCollapse
          active={settingsCollapse.isActive}
          collapsed={settingsCollapse.collapsed}
          onToggle={settingsCollapse.toggleSettings}
          summary={discover.settingsSummary}
          note={discover.settingsNote}
        >
          <GenerationWorkspace aside={!ready || settingsCollapse.collapsed ? null : recipe}>
            {discover.reuseStatus ? (
              <RecipeReuseStatus
                phase={discover.reuseStatus}
                onLeave={discover.createAnother}
                onRetry={discover.retryReuse}
              />
            ) : null}
            {discover.showReuseBanner ? (
              <RecipeReuseBanner onLeave={discover.createAnother} />
            ) : null}
            {ready ? (
              <form
                id={formId}
                ref={formRef}
                tabIndex={-1}
                onSubmit={(event) => void discover.submit(event)}
                className="scroll-mt-24 outline-none"
              >
                <fieldset
                  disabled={isGenerating}
                  className={panelVariants({
                    className: 'min-w-0 space-y-6 p-5 sm:p-6',
                  })}
                >
                  <SegmentedControl
                    label={t('discover.stepSeed')}
                    value={discover.seedMode}
                    options={[
                      { value: 'artist', label: t('discover.modeArtist') },
                      { value: 'track', label: t('discover.modeTrack') },
                    ]}
                    onChange={discover.changeSeedMode}
                  />
                  <DiscoverSeedField
                    seedMode={discover.seedMode}
                    artists={discover.shownArtists}
                    tracks={discover.shownTracks}
                    seedSearchId={discover.seedSearchId}
                    seedErrorId={rootError ? rootErrorId : undefined}
                    chipRef={seedPresentation.chipRef}
                    onSelectArtist={discover.selectArtist}
                    onSelectTrack={discover.selectTrack}
                    onRemoveArtist={discover.removeArtist}
                    onClearArtists={discover.clearArtists}
                    onRemoveTrack={discover.removeTrack}
                    onClearTracks={discover.clearTracks}
                    t={t}
                  />
                  <DiscoverSizeFields discover={discover} />
                  <RecipeDurationControl
                    minutes={discover.duration.minutes}
                    note={discover.duration.note}
                    onUseSongCount={discover.chooseExplicitSize}
                  />
                  <RecipeExclusionList
                    exclusions={discover.exclusions}
                    onRemoveArtist={discover.removeExcludedArtist}
                    onRemoveTrack={discover.removeExcludedTrack}
                  />
                  <AdvancedOptions
                    expanded={discover.advancedExpanded}
                    onToggle={discover.toggleAdvanced}
                    summary={discover.advancedSummary}
                  >
                    <OrderControl control={discover.form.control} />
                    <ResultFilterFields
                      kind={discover.discoverKind}
                      filters={discover.filters}
                      onChange={discover.setFilters}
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

function DiscoverSizeFields({ discover }: Readonly<{ discover: DiscoverForm }>) {
  const t = useT()

  return (
    <div className="space-y-6 border-t border-divider pt-6">
      <FamiliarityControl control={discover.form.control} />
      <Controller
        control={discover.form.control}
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
                discover.chooseExplicitSize()
                field.onChange(next)
                discover.fitMaxArtistsToSongs(next)
              }}
              onBlur={field.onBlur}
            />
          </div>
        )}
      />
      {discover.seedMode === 'artist' ? (
        <DiscoverMaxArtistsControl
          value={discover.maxArtists}
          songs={discover.targetTrackCount}
          clampedTo={discover.maxArtistsClampedTo}
          onChange={discover.changeMaxArtists}
        />
      ) : null}
    </div>
  )
}
