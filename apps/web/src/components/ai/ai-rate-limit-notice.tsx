import type { ReactNode } from 'react'
import { Hourglass, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { formatWaitLabel, type ApiError } from '@/lib/api-error'
import { aiRateLimitMessage } from './ai-copy'

type AiRateLimitNoticeProps = Readonly<{
  error: ApiError
  children?: ReactNode
}>

export function AiRateLimitNotice({ error, children }: AiRateLimitNoticeProps) {
  const t = useT()

  return (
    <div className="notice grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-3.5 pl-5.5 pr-4">
      <Hourglass aria-hidden className="mt-0.5 size-5 text-ink-secondary" />
      <div className="min-w-0 space-y-3">
        <div role="alert" className="space-y-1">
          <p className="type-heading">{t('ai.error.paused.title')}</p>
          <p className="leading-relaxed text-ink-secondary">{aiRateLimitMessage(error, t)}</p>
        </div>
        {children}
      </div>
    </div>
  )
}

type AiRateLimitRetryButtonProps = Readonly<{
  waitSeconds: number | null
  onRetry: () => void
}>

export function AiRateLimitRetryButton({ waitSeconds, onRetry }: AiRateLimitRetryButtonProps) {
  const t = useT()
  const wait = formatWaitLabel(t, waitSeconds)

  return (
    <Button type="button" size="sm" variant="secondary" disabled={wait !== null} onClick={onRetry}>
      <RotateCcw aria-hidden className="size-3.5 shrink-0" />
      {wait ? t('ai.error.paused.retryIn', { wait }) : t('common.retry')}
    </Button>
  )
}
