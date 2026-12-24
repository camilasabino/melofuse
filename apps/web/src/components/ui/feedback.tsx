import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cassette } from '@/components/brand/cassette'
import { Handwritten } from '@/components/brand/handwritten'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type EmptyStateProps = Readonly<{
  title: string
  body: string
  action?: { to: string; label: string }
  illustrated?: boolean
  className?: string
}>

export function EmptyState({
  title,
  body,
  action,
  illustrated = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'grid items-center gap-x-12 gap-y-6',
        illustrated
          ? 'py-2 sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] sm:py-6'
          : 'shelf px-6 py-10',
        className,
      )}
    >
      {illustrated ? (
        <div aria-hidden className="w-full max-w-72 max-sm:mx-auto sm:max-w-none">
          <Cassette label="raw" rightReelShare={0} />
        </div>
      ) : null}
      <div className="grid justify-items-start gap-3">
        <h2 className="type-title text-ink">
          <Handwritten>{title}</Handwritten>
        </h2>
        <p className="max-w-[46ch] text-pretty text-ink-secondary">{body}</p>
        {action ? (
          <Link to={action.to} className={cn(buttonVariants({ className: 'mt-2' }))}>
            {action.label}
          </Link>
        ) : null}
      </div>
    </div>
  )
}

type ErrorStateProps = Readonly<{
  message: string
  messageRole?: 'alert'
  retryLabel?: string
  onRetry?: () => void
  className?: string
  children?: ReactNode
}>

export function ErrorState({
  message,
  messageRole,
  retryLabel,
  onRetry,
  className,
  children,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        'notice notice-danger space-y-3 py-3.5 pl-5.5 pr-4',
        className,
      )}
    >
      <p role={messageRole} className="text-ink">{message}</p>
      {children}
      {onRetry && retryLabel ? (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  )
}

export function FieldError({
  children,
  id,
  role,
  className,
}: Readonly<{
  children: ReactNode
  id?: string
  role?: 'alert'
  className?: string
}>) {
  if (!children) {
    return null
  }
  return (
    <p id={id} role={role} className={cn('text-support text-danger', className)}>
      {children}
    </p>
  )
}

const statusTones = {
  neutral: 'border-divider bg-field text-ink-secondary',
  accent: 'border-accent-line bg-accent-soft text-accent-fg',
  success: 'border-success-line bg-success-soft text-success',
  warning: 'border-warning-line bg-warning-soft text-warning',
  danger: 'border-danger-line bg-danger-soft text-danger',
} as const

export type StatusTone = keyof typeof statusTones

export function StatusBadge({
  tone = 'neutral',
  icon: Icon,
  children,
  className,
}: Readonly<{
  tone?: StatusTone
  icon?: LucideIcon
  children: ReactNode
  className?: string
}>) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-art border px-2 py-0.5 text-caption font-medium leading-tight',
        statusTones[tone],
        className,
      )}
    >
      {Icon ? <Icon aria-hidden className="size-3.5" /> : null}
      {children}
    </span>
  )
}

export { LoadingState } from '@/components/ui/spinner'

