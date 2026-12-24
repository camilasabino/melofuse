import { CircleSlash } from 'lucide-react'
import type { AiMood, AiMoodNotAppliedReason } from '@melofuse/contracts'
import { useT } from '@/i18n/use-t'
import { cn } from '@/lib/utils'
import { MOOD_LABEL_KEYS, MOOD_NOT_APPLIED_REASON_KEYS } from './ai-copy'

type AiMoodNotAppliedProps = Readonly<{
  mood: AiMood
  reason: AiMoodNotAppliedReason
  heading?: 'h3' | 'h4'
  className?: string
  isPublished?: boolean
}>

export function AiMoodNotApplied({
  mood,
  reason,
  heading: Heading = 'h3',
  className,
  isPublished = false,
}: AiMoodNotAppliedProps) {
  const t = useT()
  const reasonKey =
    isPublished && reason === 'seed_not_mood_based'
      ? 'ai.moodNotApplied.seedPublished'
      : MOOD_NOT_APPLIED_REASON_KEYS[reason]

  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      <Heading className="flex items-center gap-2 type-label text-ink">
        <CircleSlash aria-hidden className="size-4 shrink-0 text-ink-secondary" />
        {t('ai.moodNotApplied.title')}
      </Heading>
      <p className="text-support text-ink-secondary">
        <span className="text-ink-secondary">{t('ai.summary.mood')}: </span>
        {t(MOOD_LABEL_KEYS[mood])}
      </p>
      <p className="text-support text-ink-secondary">{t(reasonKey)}</p>
    </div>
  )
}
