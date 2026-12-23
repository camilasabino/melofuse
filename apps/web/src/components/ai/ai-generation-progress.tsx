import type { RefObject } from 'react'
import type { AiIntentSummary, GenerationProgress } from '@melofuse/contracts'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { Melofusing } from '@/components/melofusing/melofusing'
import { phaseMessageKey } from '@/components/playlist/playlist-run-copy'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { intentSeedTracks } from './ai-intent-seeds'

type AiGenerationProgressProps = Readonly<{
  intent: AiIntentSummary
  progress: GenerationProgress | null
  isStalled: boolean
  isCancelling: boolean
  onCheckAgain: () => void
  onCancel?: () => void
  headingRef: RefObject<HTMLHeadingElement | null>
}>

function intentPicks(
  intent: AiIntentSummary,
  genreLabel: ReturnType<typeof useGenreLabel>,
): string[] {
  if (intent.artists.length > 0) {
    return intent.artists
  }
  const tracks = intentSeedTracks(intent)
  return tracks.length > 0
    ? tracks.map((track) => track.title)
    : intent.genres.map((name) => genreLabel({ name }))
}

export function AiGenerationProgress({
  intent,
  progress,
  isStalled,
  isCancelling,
  onCheckAgain,
  onCancel,
  headingRef,
}: AiGenerationProgressProps) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const stageLabel = progress ? t(phaseMessageKey(progress.phase)) : t('ai.generating.hint')

  return (
    <section aria-labelledby="ai-generation-title" className="animate-fade-up">
      <Melofusing
        titleId="ai-generation-title"
        title={t('ai.generating.title')}
        headingRef={headingRef}
        stage={stageLabel}
        announcement={isStalled ? t('ai.generating.stalled') : stageLabel}
        progress={progress}
        counts="percent"
        picks={intentPicks(intent, genreLabel)}
        isCancelling={isCancelling}
        onCancel={onCancel}
      >
        {isStalled ? (
          <div className="melofusing-plate flex-wrap justify-center px-4 py-3">
            <p className="text-support text-ink">{t('ai.generating.stalled')}</p>
            <Button type="button" variant="secondary" size="sm" onClick={onCheckAgain}>
              {t('ai.generating.checkAgain')}
            </Button>
          </div>
        ) : null}
      </Melofusing>
    </section>
  )
}
