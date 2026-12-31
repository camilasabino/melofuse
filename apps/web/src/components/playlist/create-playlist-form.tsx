import { useId } from 'react'
import { Controller } from 'react-hook-form'
import { MAX_ARTISTS, MAX_GENRES } from '@melofuse/contracts'
import { artistBoardSeeds } from '@/components/artists/artist-board-seeds'
import { GenreIcon } from '@/components/genres/genre-icon'
import { useGenreLabel } from '@/components/genres/genre-labels'
import type { BoardSeed } from '@/components/playlist/board-seed'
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
  MixArtistSource,
  MixGenreSource,
} from '@/components/playlist/mix-seed-sources'
import { Mixer } from '@/components/playlist/mixer'
import {
  RecipeDurationControl,
  RecipeExclusionList,
  RecipeReuseBanner,
  RecipeReuseStatus,
  UnavailableGenreList,
} from '@/components/playlist/recipe-reuse-panel'
import { DockSummary, RecipeStrip } from '@/components/playlist/recipe-strip'
import { ReplacePreviewDialog } from '@/components/playlist/replace-preview-dialog'
import { ResultFilterFields } from '@/components/playlist/result-filter-fields'
import { seedInk } from '@/components/playlist/song-ink'
import { useMixPlaylistForm } from '@/components/playlist/use-mix-playlist-form'
import { PageContainer } from '@/components/ui/page-container'
import { PageHeader } from '@/components/ui/page-header'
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

  return (
    <PageContainer className="max-sm:space-y-5 sm:space-y-6">
      <PageHeader
        way="mix"
        title={t('create.title')}
        description={settingsCollapse.collapsed ? undefined : t('create.subtitle')}
      />

      <div className="space-y-6">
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
          <div className="space-y-4">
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
                className="scroll-below-header-[6rem] outline-none"
              >
                <fieldset disabled={isGenerating} className="min-w-0">
                  <GenerationWorkspace
                    strip={
                      <RecipeStrip
                        way="mix"
                        songs={mix.songs}
                        songsDetail={mixSongsDetail(mix, t)}
                        budgetId={budgetId}
                      >
                        <FamiliarityControl control={mix.form.control} />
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
                          dockSummary={<DockSummary songs={mix.songs} />}
                        />
                      </RecipeStrip>
                    }
                  >
                    <MixSeedFields
                      mix={mix}
                      seedErrorId={rootError ? rootErrorId : undefined}
                    />
                    <RecipeExclusionList
                      exclusions={mix.exclusions}
                      onRemoveArtist={mix.removeExcludedArtist}
                      onRemoveTrack={mix.removeExcludedTrack}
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

function mixSongsDetail(mix: MixForm, t: ReturnType<typeof useT>): string | null {
  const isArtists = mix.mode === 'artists'
  const picks = isArtists ? mix.artists : mix.genres
  if (picks.length === 0) {
    return null
  }
  if (mix.tracksPerSource === 1) {
    return t(isArtists ? 'create.perArtistOne' : 'create.perGenreOne')
  }
  return t(isArtists ? 'create.perArtist' : 'create.perGenre', {
    songs: mix.tracksPerSource,
  })
}

function MixSeedFields({
  mix,
  seedErrorId,
}: Readonly<{ mix: MixForm; seedErrorId: string | undefined }>) {
  const t = useT()

  return (
    <>
      <SegmentedControl
        className="board-source"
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
          mixer={<ArtistMixer mix={mix} />}
          seedErrorId={seedErrorId}
          selectedIds={mix.selectedIds}
          onAddArtist={mix.addArtist}
          onClearArtists={mix.clearArtists}
          paste={mix.paste}
          suggestionsEnabled={mix.suggestionsEnabled}
        />
      ) : (
        <>
          <UnavailableGenreList
            genres={mix.unavailableGenres}
            onRemove={mix.removeUnavailableGenre}
          />
          <MixGenreSource
            genres={mix.genres}
            mixer={<GenreMixer mix={mix} />}
            seedErrorId={seedErrorId}
            onToggleGenre={mix.toggleGenre}
            isUntouchedPreset={mix.isUntouchedPreset}
            onApplyMood={mix.replaceGenres}
            onClearGenres={mix.clearGenres}
          />
        </>
      )}
    </>
  )
}

function ArtistMixer({ mix }: Readonly<{ mix: MixForm }>) {
  const t = useT()

  return (
    <SizedMixer
      name="tracksPerArtist"
      label={t('create.tracksPerArtist')}
      hint={t('create.tracksMaxPerArtist', { max: mix.artistTracks.max })}
      tracks={mix.artistTracks}
      mix={mix}
      seeds={artistBoardSeeds(mix.shownArtists, mix.removeArtist, t)}
      capacity={MAX_ARTISTS}
      emptyHint={t('create.artistsEmpty', { max: MAX_ARTISTS })}
    />
  )
}

function GenreMixer({ mix }: Readonly<{ mix: MixForm }>) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const seeds = mix.genres.map((genre, index) => {
    const name = genreLabel(genre)
    return {
      id: genre.id,
      name,
      visual: (
        <GenreIcon
          name={genre.name}
          ink={seedInk(index)}
          className="aspect-square w-full"
        />
      ),
      removeLabel: t('genre.remove', { name }),
      onRemove: () => mix.removeGenre(genre.id),
    }
  })

  return (
    <SizedMixer
      name="tracksPerGenre"
      label={t('create.tracksPerGenre')}
      hint={t('create.tracksMaxPerGenre', { max: mix.genreTracks.max })}
      tracks={mix.genreTracks}
      mix={mix}
      seeds={seeds}
      capacity={MAX_GENRES}
      emptyHint={t('create.genresEmpty', { max: MAX_GENRES })}
    />
  )
}

function SizedMixer({
  name,
  label,
  hint,
  tracks,
  mix,
  seeds,
  capacity,
  emptyHint,
}: Readonly<{
  name: 'tracksPerArtist' | 'tracksPerGenre'
  label: string
  hint: string
  tracks: MixForm['artistTracks']
  mix: MixForm
  seeds: readonly BoardSeed[]
  capacity: number
  emptyHint?: string
}>) {
  const t = useT()

  return (
    <div className="space-y-2">
      <Controller
        control={mix.form.control}
        name={name}
        render={({ field }) => (
          <Mixer
            seeds={seeds}
            capacity={capacity}
            emptyHint={emptyHint}
            fader={{
              id: name,
              label,
              hint,
              max: tracks.max,
              value: field.value,
              valueText: formatSongCount(tracks.count, t),
              adjustment: tracks.adjustment,
              onChange: (next) => {
                tracks.clearAdjustment()
                mix.chooseExplicitSize()
                field.onChange(next)
              },
              onBlur: field.onBlur,
            }}
          />
        )}
      />
      <RecipeDurationControl
        minutes={mix.duration.minutes}
        note={mix.duration.note}
        onUseSongCount={mix.chooseExplicitSize}
      />
    </div>
  )
}
