import { CircleSlash } from 'lucide-react'
import type { AiUnmetConstraint } from '@melofuse/contracts'
import { useT } from '@/i18n/use-t'
import { CATEGORY_LABEL_KEYS } from './ai-copy'

export function AiUnusedConstraints({
  title,
  hint,
  heading: Heading = 'h3',
  constraints,
}: Readonly<{
  title: string
  hint?: string
  heading?: 'h3' | 'h4'
  constraints: readonly AiUnmetConstraint[]
}>) {
  const t = useT()

  return (
    <div className="min-w-0 space-y-1.5">
      <Heading className="flex items-center gap-2 type-label text-ink">
        <CircleSlash aria-hidden className="size-4 shrink-0 text-ink-secondary" />
        {title}
      </Heading>
      {hint ? <p className="text-support text-ink-secondary">{hint}</p> : null}
      <ul className="space-y-1 text-support text-ink-secondary">
        {constraints.map((constraint) => (
          <li key={`${constraint.category}:${constraint.userText}`} className="break-words">
            <span>{t(CATEGORY_LABEL_KEYS[constraint.category])}: </span>“{constraint.userText}”
          </li>
        ))}
      </ul>
    </div>
  )
}
