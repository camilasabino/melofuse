import type { RefObject } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { requestSegments } from './ai-request-marks'
import { lettering } from './lettering'
import { Notepad } from './notepad'

type AiCurrentRequestProps = Readonly<{
  prompt: string
  unusedPhrases: readonly string[]
  onEdit: () => void
  editButtonRef?: RefObject<HTMLButtonElement | null>
}>

export function AiCurrentRequest({
  prompt,
  unusedPhrases,
  onEdit,
  editButtonRef,
}: AiCurrentRequestProps) {
  const t = useT()

  return (
    <section aria-labelledby="ai-current-request-title" className="min-w-0">
      <Notepad>
        <div className="notepad-head">
          <h2 id="ai-current-request-title" className="type-label text-ink">
            {t('ai.requestTitle')}
          </h2>
          <Button ref={editButtonRef} variant="ghost" size="sm" onClick={onEdit}>
            <Pencil aria-hidden className="size-4" />
            {t('ai.editRequest')}
          </Button>
        </div>
        <p className="notepad-text" {...lettering(prompt)}>
          “
          {requestSegments(prompt, unusedPhrases).map(({ text, unused }, index) =>
            unused ? <s key={index}>{text}</s> : text,
          )}
          ”
        </p>
      </Notepad>
    </section>
  )
}
