import { useId, type FormEvent, type KeyboardEvent, type RefObject } from 'react'
import { AI_PROMPT_MAX_LENGTH } from '@melofuse/contracts'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/feedback'
import { Label } from '@/components/ui/label'
import { useFormDock } from '@/hooks/use-form-dock'
import { useT } from '@/i18n/use-t'
import { cn } from '@/lib/utils'
import { Notepad, NotepadField } from './notepad'

type AiPromptFormProps = Readonly<{
  prompt: string
  onPromptChange: (prompt: string) => void
  onSubmit: () => void
  isPending: boolean
  isSubmitBlocked?: boolean
  isAnsweringFirst?: boolean
  validationError: string | null
  textareaRef: RefObject<HTMLTextAreaElement | null>
  onCancel?: () => void
}>

export function AiPromptForm({
  prompt,
  onPromptChange,
  onSubmit,
  isPending,
  isSubmitBlocked = false,
  isAnsweringFirst = false,
  validationError,
  textareaRef,
  onCancel,
}: AiPromptFormProps) {
  const t = useT()
  const promptId = useId()
  const hintId = useId()
  const errorId = useId()
  const isDocked = useFormDock(!isAnsweringFirst)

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

  return (
    <form onSubmit={submit} aria-busy={isPending} className="min-w-0">
      <Notepad writable busy={isPending}>
        <div className="notepad-head">
          <Label htmlFor={promptId}>{t('ai.promptLabel')}</Label>
          {onCancel && !isPending ? (
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              {t('ai.cancelEdit')}
            </Button>
          ) : null}
        </div>
        <NotepadField
          ref={textareaRef}
          id={promptId}
          value={prompt}
          onChange={(event) => onPromptChange(event.target.value)}
          onKeyDown={submitWithShortcut}
          placeholder={t('ai.promptPlaceholder')}
          maxLength={AI_PROMPT_MAX_LENGTH}
          rows={4}
          readOnly={isPending}
          aria-invalid={validationError ? true : undefined}
          aria-describedby={validationError ? `${errorId} ${hintId}` : hintId}
        />
        <div
          className={cn(
            'notepad-foot flex flex-wrap items-center justify-between gap-x-5 gap-y-3 empty:hidden',
            !isDocked && 'key-row [--key-drop:7px]',
          )}
        >
          <div className="min-w-0 space-y-1">
            <FieldError>
              {validationError ? <span id={errorId}>{validationError}</span> : null}
            </FieldError>
            <p
              id={hintId}
              className={cn(
                'type-caption text-ink-secondary max-sm:hidden pointer-coarse:hidden',
                isPending && 'sr-only',
              )}
            >
              {t('ai.promptHint')}
            </p>
          </div>
          <div
            data-action-dock={isDocked ? 'compact' : undefined}
            className={cn(isDocked ? 'form-dock' : 'max-sm:w-full')}
          >
            <Button
              type="submit"
              size={isDocked ? 'default' : 'lg'}
              variant={isAnsweringFirst ? 'secondary' : 'default'}
              className="w-full"
              loading={isPending}
              disabled={isSubmitBlocked}
            >
              {isPending ? t('ai.submitting') : t('ai.submit')}
            </Button>
          </div>
        </div>
      </Notepad>
    </form>
  )
}
