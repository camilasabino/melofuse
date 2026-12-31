import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type PageContainerProps = Readonly<{
  width?: 'form' | 'wide'
  rhythm?: 'page' | 'workspace'
  className?: string
  children: ReactNode
}>

export function PageContainer({
  width = 'wide',
  rhythm = 'page',
  className,
  children,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        'w-full min-w-0 animate-fade-in',
        rhythm === 'page' ? 'space-y-(--page-gap)' : 'space-y-(--workspace-gap)',
        width === 'form' && 'max-w-3xl',
        className,
      )}
    >
      {children}
    </div>
  )
}
