import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type AiRefinementBadgeProps = Readonly<{
  tone: 'added' | 'removed' | 'moved' | 'kept'
  icon: ReactNode
  children: ReactNode
  label?: string
}>

const TONE_CLASS_NAMES: Record<AiRefinementBadgeProps['tone'], string> = {
  added: 'bg-paper text-print',
  removed: 'bg-pit text-danger',
  moved: 'bg-pit text-ink-secondary',
  kept: 'bg-pit text-ink-secondary',
}

export function AiRefinementBadge({ tone, icon, children, label }: AiRefinementBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-art px-2 py-1 type-caption leading-tight forced-colors:border font-medium',
        TONE_CLASS_NAMES[tone],
      )}
    >
      {icon}
      {label ? (
        <>
          <span aria-hidden>{children}</span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        children
      )}
    </span>
  )
}
