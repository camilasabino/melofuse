import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { Pencil } from 'lucide-react'
import { PLAYLIST_NAME_MAX_LENGTH, type TrackDto } from '@melofuse/contracts'
import type { CassetteLabel } from '@/components/brand/cassette'
import { CassetteTitle, FuselistCassette } from '@/components/playlist/fuselist-cassette'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useT } from '@/i18n/use-t'

type PlaylistTitleFieldProps = Readonly<{
  label: CassetteLabel
  tracks: readonly TrackDto[]
  resultKey: string
  titleId: string
  title: string | null
  suggestedTitle: string
  onTitleChange: (title: string | null) => void
  isLocked: boolean
  headingRef: RefObject<HTMLHeadingElement | null>
  headingDescriptionId?: string
  status?: ReactNode
  children: ReactNode
}>

export function PlaylistTitleField({
  label,
  tracks,
  resultKey,
  titleId,
  title,
  suggestedTitle,
  onTitleChange,
  isLocked,
  headingRef,
  headingDescriptionId,
  status = null,
  children,
}: PlaylistTitleFieldProps) {
  const t = useT()
  const inputId = useId()
  const formId = useId()
  const [isEditing, setIsEditing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)
  const displayTitle = title?.trim() || suggestedTitle
  const showsInput = isEditing && !isLocked

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus()
    } else if (wasEditing.current) {
      editButtonRef.current?.focus()
    }
    wasEditing.current = isEditing
  }, [isEditing])

  function restoreSuggestionIfEmpty() {
    if (title !== null && title.trim() === '') {
      onTitleChange(null)
    }
  }

  function finishEditing(event?: FormEvent) {
    event?.preventDefault()
    restoreSuggestionIfEmpty()
    setIsEditing(false)
  }

  return (
    <div className="space-y-1.5">
      <FuselistCassette label={label} tracks={tracks} resultKey={resultKey}>
        {showsInput ? (
          <div className="p-1 [--color-focus:var(--color-print)]">
            <Label htmlFor={inputId} id={titleId} className="sr-only">
              {t('ai.result.titleLabel')}
            </Label>
            <Input
              ref={inputRef}
              id={inputId}
              form={formId}
              value={title ?? suggestedTitle}
              maxLength={PLAYLIST_NAME_MAX_LENGTH}
              onChange={(event) => onTitleChange(event.target.value)}
              onBlur={restoreSuggestionIfEmpty}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  finishEditing()
                }
              }}
            />
          </div>
        ) : (
          <h2
            id={titleId}
            ref={headingRef}
            aria-describedby={headingDescriptionId}
            tabIndex={-1}
            className="outline-none"
          >
            <CassetteTitle>{displayTitle}</CassetteTitle>
          </h2>
        )}
      </FuselistCassette>

      <div>
        {status || !isLocked ? (
          <div className="flex min-h-11 items-center justify-between gap-3">
            <div className="min-w-0">{status}</div>
            {showsInput ? (
              <form id={formId} onSubmit={finishEditing} className="shrink-0">
                <Button type="submit" variant="secondary" size="sm">
                  {t('ai.result.doneEditingTitle')}
                </Button>
              </form>
            ) : null}
            {isEditing || isLocked ? null : (
              <Button
                ref={editButtonRef}
                type="button"
                variant="ghost"
                size="sm"
                className="-me-2"
                onClick={() => setIsEditing(true)}
              >
                <Pencil aria-hidden className="size-3.5" />
                {t('ai.result.editTitle')}
              </Button>
            )}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  )
}
