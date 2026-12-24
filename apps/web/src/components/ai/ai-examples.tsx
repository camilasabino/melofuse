import { Handwritten } from '@/components/brand/handwritten'
import type { MessageKey } from '@/i18n/messages'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

export function AiExamples({
  label,
  examples,
  disabled = false,
  row = false,
  onPick,
}: Readonly<{
  label: string
  examples: readonly MessageKey[]
  disabled?: boolean
  row?: boolean
  onPick: (text: string) => void
}>) {
  const t = useT()

  return (
    <div className="min-w-0 space-y-3">
      <p className="type-label text-ink">{label}</p>
      <ul className="example-strips" data-row={row ? '' : undefined}>
        {examples.map((key) => (
          <li key={key}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(t(key))}
              className={cn('paper-strip example-strip cursor-pointer', focusRing)}
            >
              <Handwritten>{t(key)}</Handwritten>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
