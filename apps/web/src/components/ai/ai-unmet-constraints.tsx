import { Info } from 'lucide-react'
import type { AiGenerationUnmetConstraint } from '@melofuse/contracts'
import { useT } from '@/i18n/use-t'
import { unmetConstraintView } from './ai-generation-copy'

export function AiUnmetConstraints({
  constraints,
  isPublished = false,
}: Readonly<{
  constraints: readonly AiGenerationUnmetConstraint[]
  isPublished?: boolean
}>) {
  const t = useT()

  if (constraints.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="ai-unmet-title"
      className="notice space-y-1.5 py-3.5 pl-5.5 pr-4"
    >
      <h3 id="ai-unmet-title" className="flex items-start gap-2.5 type-label">
        <Info aria-hidden className="size-5 shrink-0 text-ink-secondary" />
        {t('ai.unmet.title')}
      </h3>
      <ul className="space-y-1 pl-7.5 text-support">
        {constraints.map((constraint) => {
          const view = unmetConstraintView(constraint, t, isPublished)
          return (
            <li key={view.key} className="break-words">
              <span className="font-medium text-ink-secondary">{view.label}: </span>
              <span className="text-ink-secondary">{view.message}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
