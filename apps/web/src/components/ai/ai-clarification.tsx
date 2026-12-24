import type { RefObject } from 'react'
import { Pencil } from 'lucide-react'
import type { AiClarification as AiClarificationDto } from '@melofuse/contracts'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { Handwritten } from '@/components/brand/handwritten'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { CATEGORY_LABEL_KEYS, clarificationMessage, optionLabel } from './ai-copy'

type AiClarificationProps = Readonly<{
  clarification: AiClarificationDto
  isPending: boolean
  onChoose: (optionId: string) => void
  onEdit: () => void
  headingRef: RefObject<HTMLHeadingElement | null>
}>

export function AiClarification({
  clarification,
  isPending,
  onChoose,
  onEdit,
  headingRef,
}: AiClarificationProps) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const hasOptions = clarification.options.length > 0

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

      {clarification.unsupportedConstraints.length > 0 ? (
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

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-support">
          {hasOptions ? t('ai.clarify.orEdit') : t('ai.clarify.edit')}
        </p>
        <Button
          type="button"
          variant={hasOptions ? 'ghost' : 'secondary'}
          size="sm"
          disabled={isPending}
          onClick={onEdit}
        >
          <Pencil aria-hidden className="size-3.5" />
          {t('ai.editRequest')}
        </Button>
      </div>
    </section>
  )
}
