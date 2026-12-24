import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/feedback'
import { useFormDock } from '@/hooks/use-form-dock'
import { useT } from '@/i18n/use-t'
import { cn } from '@/lib/utils'
import { AiRequestNotice } from './ai-request-notice'

type AiReviewActionsProps = Readonly<{
  requestError: string | null
  onCreate: () => void
  onStartOver: () => void
}>

export function AiReviewActions({
  requestError,
  onCreate,
  onStartOver,
}: AiReviewActionsProps) {
  const t = useT()
  const hintId = useId()
  const isDocked = useFormDock(true)

  return (
    <div className="space-y-3">
      {requestError ? (
        <AiRequestNotice>
          <ErrorState message={requestError} messageRole="alert" />
        </AiRequestNotice>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div
          data-action-dock={isDocked ? 'compact' : undefined}
          className={cn(isDocked ? 'form-dock' : 'contents')}
        >
          <Button
            type="button"
            size={isDocked ? 'default' : 'lg'}
            className={isDocked ? 'w-full' : 'max-sm:w-full'}
            aria-describedby={hintId}
            onClick={onCreate}
          >
            <span aria-hidden className="record-mark" />
            {t('ai.createPlaylist')}
          </Button>
          <p
            id={hintId}
            className={cn('text-ink-secondary', !isDocked && 'order-1 basis-full type-caption')}
          >
            {t('ai.createHint')}
          </p>
        </div>
        <Button type="button" variant="ghost" onClick={onStartOver}>
          {t('ai.startOver')}
        </Button>
      </div>
    </div>
  )
}
