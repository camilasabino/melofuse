import type { RefObject } from 'react'
import { CircleCheck } from 'lucide-react'
import type { AiClarification as AiClarificationDto } from '@melofuse/contracts'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { Handwritten } from '@/components/brand/handwritten'
import { FactRows } from '@/components/playlist/recipe-summary'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { CATEGORY_LABEL_KEYS, clarificationMessage, optionLabel } from './ai-copy'
import { recognizedFacts } from './ai-criteria-facts'
import { AiUnusedConstraints } from './ai-unused-constraints'

type AiClarificationProps = Readonly<{
  clarification: AiClarificationDto
  isPending: boolean
  onChoose: (optionId: string) => void
  headingRef: RefObject<HTMLHeadingElement | null>
}>

export function AiClarification({
  clarification,
  isPending,
  onChoose,
  headingRef,
}: AiClarificationProps) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const hasOptions = clarification.options.length > 0
  const needsStartingPoint =
    clarification.reason === 'ambiguous_request' ||
    clarification.reason === 'unsupported_constraint'

  return (
    <section
      aria-labelledby="ai-clarification-title"
      className="question-note space-y-4"
    >
      <h2
        id="ai-clarification-title"
        ref={headingRef}
        tabIndex={-1}
        className="answer-title"
      >
        <Handwritten>{t('ai.clarify.title')}</Handwritten>
      </h2>
      <p className="text-pretty">
        {clarificationMessage(clarification, t)}
      </p>

      {clarification.recognizedCriteria ? (
        <div className="min-w-0 space-y-1.5">
          <h3 className="flex items-center gap-2 type-label text-ink">
            <CircleCheck aria-hidden className="size-4 shrink-0 text-ink-secondary" />
            {t('ai.clarify.recognized')}
          </h3>
          <FactRows items={recognizedFacts(clarification.recognizedCriteria, t)} />
        </div>
      ) : null}

      {needsStartingPoint && clarification.unsupportedConstraints.length > 0 ? (
        <AiUnusedConstraints
          title={t('ai.summary.unmet')}
          constraints={clarification.unsupportedConstraints}
        />
      ) : null}

      {!needsStartingPoint && clarification.unsupportedConstraints.length > 0 ? (
        <ul className="space-y-1 text-support text-ink-secondary">
          {clarification.unsupportedConstraints.map((constraint) => (
            <li key={`${constraint.category}:${constraint.userText}`}>
              <span className="text-ink-secondary">{t(CATEGORY_LABEL_KEYS[constraint.category])}: </span>
              “{constraint.userText}”
            </li>
          ))}
        </ul>
      ) : null}

      {hasOptions ? (
        <fieldset disabled={isPending}>
          <legend className="sr-only">
            {t('ai.clarify.optionsLabel')}
          </legend>
          <div className="grid gap-3 sm:max-[74.5rem]:grid-cols-2">
            {clarification.options.map((option) => (
              <Button
                key={option.id}
                variant="secondary"
                className="w-full"
                onClick={() => onChoose(option.id)}
              >
                {optionLabel(option, clarification, t, genreLabel)}
              </Button>
            ))}
          </div>
        </fieldset>
      ) : null}

    </section>
  )
}
