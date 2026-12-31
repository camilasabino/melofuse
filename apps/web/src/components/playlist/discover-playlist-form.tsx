import { useId } from 'react'
import { Controller } from 'react-hook-form'
import { DiscoverBackLink } from '@/components/playlist/discover-back-link'
import {
  DISCOVER_SIZE_MARKS,
  DISCOVER_SIZE_SCALE,
} from '@/components/playlist/discover-max-artists'
import { DiscoverMaxArtistsControl } from '@/components/playlist/discover-max-artists-control'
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
import { DockSummary, RecipeStrip } from '@/components/playlist/recipe-strip'
import { ReplacePreviewDialog } from '@/components/playlist/replace-preview-dialog'
import { ResultFilterFields } from '@/components/playlist/result-filter-fields'
import { useDiscoverPlaylistForm } from '@/components/playlist/use-discover-playlist-form'
import { Fader } from '@/components/ui/fader'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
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

  return (
    <PageContainer rhythm="workspace">
      <div className="space-y-(--title-gap)">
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

      <div className="space-y-(--workspace-gap)">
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
          <div className="space-y-4">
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
                className="scroll-below-header-[6rem] outline-none"
              >
                <fieldset disabled={isGenerating} className="min-w-0">
                  <GenerationWorkspace
                    strip={
                      <RecipeStrip
                        way="discover"
                        songs={discover.targetTrackCount}
                        songsDetail={discoverSongsDetail(discover, t)}
                        budgetId={budgetId}
                      >
                        <FamiliarityControl control={discover.form.control} />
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
                          dockSummary={<DockSummary songs={discover.targetTrackCount} />}
                        />
                      </RecipeStrip>
                    }
                  >
                    <SegmentedControl
                      className="board-source"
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
                    <RecipeExclusionList
                      exclusions={discover.exclusions}
                      onRemoveArtist={discover.removeExcludedArtist}
                      onRemoveTrack={discover.removeExcludedTrack}
                    />
                  </GenerationWorkspace>
                </fieldset>
              </form>
            ) : null}
          </div>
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

function discoverSongsDetail(
  { seedMode, seedNames }: DiscoverForm,
  t: ReturnType<typeof useT>,
): string | null {
  if (seedNames.length === 0) {
    return null
  }
  if (seedNames.length === 1) {
    return t('discover.summarySeed', { seed: seedNames[0] })
  }
  return t(seedMode === 'track' ? 'discover.summarySongs' : 'discover.summaryArtists', {
    count: seedNames.length,
  })
}

function DiscoverSizeFields({ discover }: Readonly<{ discover: DiscoverForm }>) {
  const t = useT()

  return (
    <div className="space-y-2">
      <div className="size-board">
        <Controller
          control={discover.form.control}
          name="targetTrackCount"
          render={({ field }) => (
            <Fader
              id="discoverTargetTrackCount"
              label={t('discover.stepDetails')}
              min={DISCOVER_SIZE_SCALE.min}
              max={DISCOVER_SIZE_SCALE.max}
              marks={DISCOVER_SIZE_MARKS}
              value={field.value}
              valueText={formatSongCount(field.value, t)}
              onChange={(next) => {
                discover.chooseExplicitSize()
                field.onChange(next)
                discover.fitMaxArtistsToSongs(next)
              }}
              onBlur={field.onBlur}
            />
          )}
        />
        {discover.seedMode === 'artist' ? (
          <DiscoverMaxArtistsControl
            value={discover.maxArtists}
            songs={discover.targetTrackCount}
            clamp={discover.maxArtistsClamp}
            onChange={discover.changeMaxArtists}
          />
        ) : null}
      </div>
      <RecipeDurationControl
        minutes={discover.duration.minutes}
        note={discover.duration.note}
        onUseSongCount={discover.chooseExplicitSize}
      />
    </div>
  )
}
