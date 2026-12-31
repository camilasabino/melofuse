import type { Ref } from 'react'
import { DiscoverFromResultProvider } from '@/components/playlist/discover-from-result'
import { runResultSource } from '@/components/playlist/discover-result-source'
import type { DiscoverResultSeed } from '@/components/playlist/discover-seed-handoff'
import { GenerationResultPanel } from '@/components/playlist/generation-result-panel'
import type { RunFailureView } from '@/components/playlist/generation-result-helpers'
import { generationFormCopy } from '@/components/playlist/playlist-run-copy'
import { RecipeOutcomeNotes } from '@/components/playlist/recipe-reuse-panel'
import { ResumePreviewOffer } from '@/components/playlist/resume-preview-offer'
import type { useCopiedLink } from '@/hooks/use-generation-feedback'
import type { usePlaylistRun } from '@/hooks/use-playlist-run'
import { useSlowRunHint } from '@/hooks/use-slow-run-hint'
import type { AppMode } from '@/lib/capabilities'
import { outcomeFillRequestCount } from '@/lib/playlist-generation'

type GenerationRunResultProps = Readonly<{
  feature: 'mix' | 'discover'
  mode: AppMode
  playlistRun: ReturnType<typeof usePlaylistRun>
  copiedLink: ReturnType<typeof useCopiedLink>
  regionRef: Ref<HTMLDivElement>
  failure: RunFailureView | null
  seedNames: readonly string[]
  omittedNames: string[]
  durationMinutes: number | null
  onDiscoverSamePage?: (seed: DiscoverResultSeed) => void
  onCancel: () => void
  onAdjust: () => void
  onCreateAnother: () => void
}>

export function GenerationRunResult({
  feature,
  mode,
  playlistRun,
  copiedLink,
  regionRef,
  failure,
  seedNames,
  omittedNames,
  durationMinutes,
  onDiscoverSamePage,
  onCancel,
  onAdjust,
  onCreateAnother,
}: GenerationRunResultProps) {
  const { run, result, curation, spotifySession } = playlistRun
  const copy = generationFormCopy(mode, feature)
  const slowHintKey = useSlowRunHint(feature, playlistRun.startedAt)

  return (
    <div
      ref={regionRef}
      tabIndex={-1}
      className="scroll-below-header-[6rem] outline-none empty:hidden"
    >
      <ResumePreviewOffer feature={feature} />
      <RecipeOutcomeNotes
        omittedNames={omittedNames}
        durationMinutes={durationMinutes}
      />
      <DiscoverFromResultProvider
        source={runResultSource(run)}
        onSamePage={onDiscoverSamePage}
      >
        <GenerationResultPanel
          mode={mode}
          isGenerating={playlistRun.isActive}
          result={result}
          progress={playlistRun.progress}
          failure={failure}
          requestedTrackCount={result ? outcomeFillRequestCount(result) : 0}
          workingTitleKey={copy.workingTitle}
          workingHintKey={copy.workingHint}
          requestStarted={playlistRun.isActive}
          slowHintKey={slowHintKey}
          picks={seedNames}
          onCancel={onCancel}
          preparedTransfer={playlistRun.preparedTransfer}
          onTransferPrepared={playlistRun.attachTransfer}
          editing={
            curation
              ? {
                  curation,
                  canEdit: playlistRun.canEditTracks,
                  onChange: playlistRun.setCuration,
                }
              : null
          }
          spotify={
            spotifySession && run
              ? {
                  session: spotifySession,
                  actions: playlistRun.spotifyActions,
                  focusOnArrival: !run.seen,
                }
              : null
          }
          copied={copiedLink.copied}
          onCopy={(url) => void copiedLink.copy(url)}
          onRetry={() => void playlistRun.rerun()}
          onAdjust={onAdjust}
          onCreateAnother={onCreateAnother}
        />
      </DiscoverFromResultProvider>
    </div>
  )
}
