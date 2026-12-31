import type { ReactNode } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { cn, focusRing } from '@/lib/utils'

type NoticeProps = Readonly<{
  icon: LucideIcon
  role: 'alert' | 'status'
  action?: ReactNode
  dismiss?: Readonly<{ label: string; onDismiss: () => void }>
  className?: string
  children: ReactNode
}>

export function Notice({
  icon: Icon,
  role,
  action,
  dismiss,
  className,
  children,
}: NoticeProps) {
  return (
    <div
      role={role}
      className={cn(
        'notice notice-row mb-(--page-gap) grid min-h-14 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 sm:key-row sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]',
        className,
      )}
    >
      <Icon aria-hidden className="size-4.5 text-ink-secondary" />
      <p
        className={cn(
          'min-w-0 py-2 text-support text-ink-body',
          !dismiss && 'max-sm:col-span-2 max-sm:pr-3',
        )}
      >
        {children}
      </p>
      {action ? (
        <div className="pb-2 pr-2.5 max-sm:col-span-2 max-sm:col-start-2 max-sm:row-start-2 sm:pb-0">
          {action}
        </div>
      ) : null}
      {dismiss ? (
        <button
          type="button"
          onClick={dismiss.onDismiss}
          aria-label={dismiss.label}
          title={dismiss.label}
          className={cn(
            'inline-flex size-11 items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-hover hover:text-ink max-sm:col-start-3 max-sm:row-start-1',
            focusRing,
          )}
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  )
}
