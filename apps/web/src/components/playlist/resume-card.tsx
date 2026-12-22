import { X } from 'lucide-react'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

export const resumeCardClass =
  'space-y-3 rounded-panel border border-seed-line bg-panel p-4 shadow-panel sm:p-5'

export function DismissNoticeButton({
  onDismiss,
}: Readonly<{ onDismiss: () => void }>) {
  const t = useT()

  return (
    <button
      type="button"
      aria-label={t('runStatus.dismiss')}
      onClick={onDismiss}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-hover hover:text-ink',
        focusRing,
      )}
    >
      <X aria-hidden className="size-4.5" />
    </button>
  )
}
