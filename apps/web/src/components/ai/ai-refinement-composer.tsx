import { useId, type FormEvent, type KeyboardEvent, type RefObject } from 'react'
import { Pin } from 'lucide-react'
import { AI_REFINEMENT_MAX_LENGTH } from '@melofuse/contracts'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/feedback'
import { Label } from '@/components/ui/label'
import { useT } from '@/i18n/use-t'
import type { MessageKey } from '@/i18n/messages'
import { formatWaitLabel, type ApiError } from '@/lib/api-error'
import { AiExamples } from './ai-examples'
import { AiRateLimitNotice } from './ai-rate-limit-notice'
import { Notepad, NotepadField } from './notepad'

const EXAMPLE_KEYS: readonly MessageKey[] = [
  'ai.refine.example.lessMainstream',
  'ai.refine.example.removeArtist',
  'ai.refine.example.keepFirst',
  'ai.refine.example.trackCount',
]

type AiRefinementComposerProps = Readonly<{
  text: string
  onTextChange: (text: string) => void
  onSubmit: () => void
  onCancel: () => void
  isPending: boolean
  blockedBy: string | null
  validationError: string | null
  requestError: string | null
  rateLimitError: ApiError | null
  rateLimitWaitSeconds: number | null
  selectedCount: number
  keptCount: number
  textareaRef: RefObject<HTMLTextAreaElement | null>
}>

export function AiRefinementComposer({
  text,
  onTextChange,
  onSubmit,
  onCancel,
  isPending,
  blockedBy,
  validationError,
  requestError,
  rateLimitError,
  rateLimitWaitSeconds,
  selectedCount,
  keptCount,
  textareaRef,
}: AiRefinementComposerProps) {
  const t = useT()
  const headingId = useId()
  const fieldId = useId()
  const hintId = useId()
  const errorId = useId()
  const wait = formatWaitLabel(t, rateLimitWaitSeconds)

  function submit(event: FormEvent) {
    event.preventDefault()
    onSubmit()
  }

  function submitWithShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      onSubmit()
    }
  }

  function submitLabel() {
    if (isPending) {
      return t('ai.refine.refining')
    }
    return wait ? t('ai.error.paused.retryIn', { wait }) : t('ai.refine.submit')
  }

  function applyExample(example: string) {
    onTextChange(example)
    textareaRef.current?.focus()
  }

  return (
    <section aria-labelledby={headingId} className="animate-fade-up">
      <form onSubmit={submit} className="ai-desk" aria-busy={isPending}>
        <Notepad size="small" writable busy={isPending}>
          <div className="notepad-head">
            <h3 id={headingId} className="type-heading text-ink">
              {t('ai.refine.title')}
            </h3>
          </div>
          <div className="notepad-foot space-y-1 pt-0! pb-2">
            <Label htmlFor={fieldId}>{t('ai.refine.label')}</Label>
            <p id={hintId} className="text-support text-ink-secondary">
              {t('ai.refine.hint')}
            </p>
          </div>
          <NotepadField
            ref={textareaRef}
            id={fieldId}
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            onKeyDown={submitWithShortcut}
            placeholder={t('ai.refine.placeholder')}
            maxLength={AI_REFINEMENT_MAX_LENGTH}
            rows={2}
            readOnly={isPending}
            aria-invalid={validationError ? true : undefined}
            aria-describedby={validationError ? `${errorId} ${hintId}` : hintId}
          />
          <div className="notepad-foot space-y-3">
            <FieldError>
              {validationError ? <span id={errorId}>{validationError}</span> : null}
            </FieldError>

            {requestError && !isPending ? (
              <p role="alert" className="text-support leading-relaxed text-danger">
                {requestError}
              </p>
            ) : null}

            {rateLimitError && !isPending ? <AiRateLimitNotice error={rateLimitError} /> : null}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="submit"
                className="max-sm:w-full"
                loading={isPending}
                disabled={wait !== null || blockedBy !== null}
                aria-describedby={blockedBy ?? undefined}
              >
                {submitLabel()}
              </Button>
              {isPending ? null : (
                <Button type="button" variant="ghost" className="max-sm:w-full" onClick={onCancel}>
                  {t('ai.refine.cancel')}
                </Button>
              )}
            </div>
          </div>
        </Notepad>

        <div className="min-w-0 space-y-4">
          <AiExamples
            row
            label={t('ai.refine.examplesLabel')}
            examples={EXAMPLE_KEYS}
            disabled={isPending}
            onPick={applyExample}
          />
          <div className="space-y-1 text-support text-ink-secondary">
            <p className="flex items-start gap-2">
              <Pin aria-hidden className="mt-0.5 size-4 shrink-0" />
              {t('ai.refine.keepHint')}
            </p>
            {keptCount > 0 ? (
              <p className="pl-6">
                {keptCount === 1
                  ? t('ai.refine.keptAlreadyOne')
                  : t('ai.refine.keptAlreadyMany', { count: keptCount })}
              </p>
            ) : null}
            {selectedCount > 0 ? (
              <p className="pl-6 font-medium text-ink">
                {selectedCount === 1
                  ? t('ai.refine.keepSelectedOne')
                  : t('ai.refine.keepSelectedMany', { count: selectedCount })}
              </p>
            ) : null}
          </div>
        </div>
      </form>
    </section>
  )
}
