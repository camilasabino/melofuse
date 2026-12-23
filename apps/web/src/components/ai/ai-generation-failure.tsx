import type { RefObject } from 'react'
import { Pencil, RotateCcw } from 'lucide-react'
import type { AiGenerationFailureDto, PlaylistKind } from '@melofuse/contracts'
import { GenerationFailureNotice } from '@/components/playlist/generation-failure-notice'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { generationFailureView } from './ai-generation-copy'

type AiGenerationFailureProps = Readonly<{
  failure: AiGenerationFailureDto
  liveError: unknown
  kind: PlaylistKind
  headingRef: RefObject<HTMLHeadingElement | null>
  onEdit: () => void
  onRetry: () => void
  onStartOver: () => void
}>

export function AiGenerationFailure({
  failure,
  liveError,
  kind,
  headingRef,
  onEdit,
  onRetry,
  onStartOver,
}: AiGenerationFailureProps) {
  const t = useT()
  const view = generationFailureView(failure, liveError, t, kind)
  const editFirst = view.recovery !== 'retry'
  const canRetry = view.recovery !== 'edit'

  return (
    <GenerationFailureNotice
      titleId="ai-failure-title"
      title={t('ai.generationError.title')}
      headingRef={headingRef}
      explainsSpotifyLimit={view.explainsSpotifyLimit}
      actions={
        <>
          {editFirst ? (
            <Button type="button" onClick={onEdit}>
              <Pencil aria-hidden className="size-4" />
              {t('ai.editRequest')}
            </Button>
          ) : null}
          {canRetry ? (
            <Button type="button" variant={editFirst ? 'secondary' : 'default'} onClick={onRetry}>
              <RotateCcw aria-hidden className="size-4" />
              {t('common.retry')}
            </Button>
          ) : null}
          <Button type="button" variant="ghost" onClick={onStartOver}>
            {t('ai.startOver')}
          </Button>
        </>
      }
    >
      <div role="alert" className="space-y-1">
        <p>{view.message}</p>
        {view.hint ? <p className="text-ink-secondary">{view.hint}</p> : null}
      </div>
    </GenerationFailureNotice>
  )
}
