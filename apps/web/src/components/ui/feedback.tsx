import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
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
        'notice notice-danger grid max-w-3xl grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-3.5 pl-5.5 pr-4',
        className,
      )}
    >
      <CircleAlert aria-hidden className="mt-0.5 size-5 text-danger" />
      <div className="min-w-0 space-y-3">
        <p role={messageRole} className="text-ink">{message}</p>
        {children}
        {onRetry && retryLabel ? (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
      </div>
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
