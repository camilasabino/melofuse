import { useEffect, useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'

import type { GenerationProgress, PlaylistTransferDto } from '@melofuse/contracts'

import { Melofusing } from '@/components/melofusing/melofusing'
import { Button } from '@/components/ui/button'
import { useConnectSpotify } from '@/hooks/use-connect-spotify'
import type { MessageKey } from '@/i18n/messages'
import { useT } from '@/i18n/use-t'
import type { AppMode } from '@/lib/capabilities'
import type { GenerationOutcome } from '@/lib/playlist-generation'

import type { TrackEditing } from './curated-tracks'
import { GenerationFailureNotice } from './generation-failure-notice'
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

function GenerationFailure({
  titleId,
  mode,
  failure,
  onRetry,
}: Readonly<{
  titleId: string
  mode: AppMode
  failure: RunFailureView
  onRetry: () => void
}>) {
  const t = useT()

  return (
    <GenerationFailureNotice
      titleId={titleId}
      title={t(failedTitleKey(mode))}
      explainsSpotifyLimit={failure.explainsSpotifyLimit}
      actions={<GenerationErrorActions recovery={failure.recovery} onRetry={onRetry} />}
    >
      <p role="alert">{failure.message}</p>
    </GenerationFailureNotice>
  )
}

function GenerationInProgress({
  titleId,
  mode,
  isGenerating,
  progress,
  workingTitleKey,
  workingHintKey,
  requestStarted = false,
  slowHintKey = null,
  picks = [],
  onCancel,
}: PanelContentProps) {
  const t = useT()

  return (
    <Melofusing
      titleId={titleId}
      title={t(workingTitleKey)}
      stage={t(progress ? phaseMessageKey(progress.phase) : workingHintKey)}
      announcement={progressAnnouncement(progress, workingHintKey, t)}
      progress={progress}
      counts="songs"
      picks={picks}
      notes={
        requestStarted ? (
          <>
            {slowHintKey ? (
              <p className="font-medium text-ink">{t(slowHintKey)}</p>
            ) : null}
            <p>{t(leaveNoteKey(mode))}</p>
          </>
        ) : null
      }
      onCancel={isGenerating ? onCancel : undefined}
    />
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
  slowHintKey?: MessageKey | null
  picks?: readonly string[]
  preparedTransfer?: PlaylistTransferDto | null
  onTransferPrepared?: (transfer: PlaylistTransferDto, preparedFor: TrackCuration) => void
  editing?: TrackEditing | null
  spotify?: SpotifyPanelBinding | null
  copied: boolean
  onCopy: (url: string) => void
  onCancel?: () => void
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
    return <GenerationInProgress {...props} />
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

  if (!isGenerating && failure) {
    return (
      <GenerationFailure
        titleId={titleId}
        mode={props.mode}
        failure={failure}
        onRetry={props.onRetry}
      />
    )
  }

  return (
    <section aria-labelledby={titleId} className="animate-fade-up">
      {isGenerating ? (
        <GenerationInProgress {...props} titleId={titleId} />
      ) : (
        <DeferredResult {...props} titleId={titleId} />
      )}
    </section>
  )
}
