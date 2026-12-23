import { useEffect, useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'

import type { GenerationProgress, PlaylistTransferDto } from '@melofuse/contracts'

import { SpotifyLimitExplanation } from '@/components/brand/spotify-limit-explanation'
import { Button } from '@/components/ui/button'
import { panelVariants } from '@/components/ui/panel-styles'
import { useConnectSpotify } from '@/hooks/use-connect-spotify'
import type { MessageKey } from '@/i18n/messages'
import { useT } from '@/i18n/use-t'
import type { AppMode } from '@/lib/capabilities'
import type { GenerationOutcome } from '@/lib/playlist-generation'
import { cn } from '@/lib/utils'

import type { TrackEditing } from './curated-tracks'
import { GenerationProgressBar } from './generation-progress-bar'
import type { RunFailureRecovery, RunFailureView } from './generation-result-helpers'
import {
  loadedGenerationResult,
  loadGenerationResult,
  preloadGenerationResult,
} from './load-generation-result'
import { phaseMessageKey } from './playlist-run-copy'
import type { SpotifyPreviewResultProps } from './spotify-preview-result'
import type { TrackCuration } from './track-curation'

function songProgressLabel(
  progress: GenerationProgress,
  t: ReturnType<typeof useT>,
): string | null {
  if (progress.phase !== 'matching_tracks') {
    return null
  }
  return t('create.progressCount', {
    current: progress.current,
    total: progress.total,
  })
}

function progressAnnouncement(
  progress: GenerationProgress | null,
  workingHintKey: MessageKey,
  t: ReturnType<typeof useT>,
): string {
  if (!progress) {
    return t(workingHintKey)
  }
  const label = t(phaseMessageKey(progress.phase))
  const count = songProgressLabel(progress, t)
  return count ? `${label}, ${count}` : label
}

function failedTitleKey(mode: AppMode): MessageKey {
  return mode === 'guest' ? 'create.failedTitleGuest' : 'create.failedTitle'
}

function leaveNoteKey(mode: AppMode): MessageKey {
  return mode === 'guest' ? 'create.leaveNoteGuest' : 'spotifyPreview.leaveNote'
}

function GeneratingState({
  mode,
  progress,
  workingHintKey,
  requestStarted,
}: Readonly<{
  mode: AppMode
  progress: GenerationProgress | null
  workingHintKey: MessageKey
  requestStarted: boolean
}>) {
  const t = useT()
  const percent = progress?.percent ?? 0
  const progressLabel = progress
    ? t(phaseMessageKey(progress.phase))
    : t(workingHintKey)
  const progressCount = progress ? songProgressLabel(progress, t) : null
  const metaLine = progressCount ?? ''

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-support font-medium text-ink">{progressLabel}</p>
        {progress ? (
          <span className="shrink-0 text-fine font-medium tabular-nums text-accent-fg">
            {percent}%
          </span>
        ) : null}
      </div>
      <GenerationProgressBar
        progress={progress}
        progressLabel={progressLabel}
      />
      {metaLine ? (
        <p className="type-caption text-ink-muted">{metaLine}</p>
      ) : null}
      {requestStarted ? (
        <p className="type-caption leading-relaxed text-ink-muted">
          {t(leaveNoteKey(mode))}
        </p>
      ) : null}
    </div>
  )
}

function ReconnectAction() {
  const t = useT()
  const connectSpotify = useConnectSpotify()
  return (
    <Button type="button" variant="secondary" onClick={connectSpotify}>
      {t('nav.connectSpotify')}
    </Button>
  )
}

function GenerationErrorActions({
  recovery,
  onRetry,
}: Readonly<{
  recovery: RunFailureRecovery
  onRetry: () => void
}>) {
  const t = useT()
  switch (recovery) {
    case 'retry':
      return (
        <Button type="button" variant="secondary" onClick={onRetry}>
          <RotateCcw aria-hidden className="size-4" />
          {t('common.retry')}
        </Button>
      )
    case 'reconnect':
      return <ReconnectAction />
    case 'none':
      return null
  }
}

function GenerationErrorState({
  failure,
  onRetry,
}: Readonly<{
  failure: RunFailureView
  onRetry: () => void
}>) {
  return (
    <div className="space-y-4">
      <p role="alert" className="text-support leading-relaxed text-danger">
        {failure.message}
      </p>
      {failure.explainsSpotifyLimit ? <SpotifyLimitExplanation /> : null}
      <GenerationErrorActions recovery={failure.recovery} onRetry={onRetry} />
    </div>
  )
}

function GenerationStatus({
  titleId,
  mode,
  progress,
  workingTitleKey,
  workingHintKey,
  requestStarted = false,
  failure,
  onRetry,
}: PanelContentProps) {
  const t = useT()

  return (
    <>
      <h2 id={titleId} className="type-heading text-ink">
        {t(failure ? failedTitleKey(mode) : workingTitleKey)}
      </h2>
      <output className="sr-only">
        {failure ? '' : progressAnnouncement(progress, workingHintKey, t)}
      </output>
      {failure ? (
        <GenerationErrorState failure={failure} onRetry={onRetry} />
      ) : (
        <GeneratingState
          mode={mode}
          progress={progress}
          workingHintKey={workingHintKey}
          requestStarted={requestStarted}
        />
      )}
    </>
  )
}

export type SpotifyPanelBinding = Readonly<
  Pick<SpotifyPreviewResultProps, 'session' | 'actions' | 'focusOnArrival'>
>

export type GenerationResultProps = Readonly<{
  mode: AppMode
  isGenerating: boolean
  result: GenerationOutcome | null
  progress: GenerationProgress | null
  failure: RunFailureView | null
  requestedTrackCount: number
  workingTitleKey: MessageKey
  workingHintKey: MessageKey
  requestStarted?: boolean
  preparedTransfer?: PlaylistTransferDto | null
  onTransferPrepared?: (transfer: PlaylistTransferDto, preparedFor: TrackCuration) => void
  editing?: TrackEditing | null
  spotify?: SpotifyPanelBinding | null
  copied: boolean
  onCopy: (url: string) => void
  onRetry: () => void
  onAdjust: () => void
  onCreateAnother: () => void
}>

export type PanelContentProps = GenerationResultProps & { titleId: string }

function DeferredResult(props: PanelContentProps) {
  // The run is marked seen on arrival, even if its UI is still downloading.
  const [focusOnArrival] = useState(props.spotify?.focusOnArrival ?? false)
  const [panel, setPanel] = useState(loadedGenerationResult)
  const [failure, setFailure] = useState<unknown>(null)

  useEffect(() => {
    if (!panel) {
      void loadGenerationResult().then(setPanel, setFailure)
    }
  }, [panel])

  if (failure) {
    throw failure
  }
  if (!panel) {
    return <GenerationStatus {...props} />
  }

  return (
    <panel.ReadyResult
      {...props}
      spotify={props.spotify ? { ...props.spotify, focusOnArrival } : null}
    />
  )
}

export function GenerationResultPanel(props: GenerationResultProps) {
  const titleId = useId()
  const { isGenerating, failure, result } = props

  useEffect(() => {
    if (isGenerating) {
      preloadGenerationResult()
    }
  }, [isGenerating])

  if (!isGenerating && !result && !failure) {
    return null
  }

  const showError = !isGenerating && failure != null
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'animate-fade-up',
        (isGenerating || showError) &&
          panelVariants({
            tone: showError ? 'danger' : 'default',
            className: 'space-y-4 p-5 sm:p-6',
          }),
      )}
    >
      {isGenerating || showError ? (
        <GenerationStatus
          {...props}
          titleId={titleId}
          failure={showError ? failure : null}
        />
      ) : (
        <DeferredResult {...props} titleId={titleId} />
      )}
    </section>
  )
}
