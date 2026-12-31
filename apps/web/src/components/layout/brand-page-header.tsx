import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { MelofuseLogo } from '@/components/brand/melofuse-mark'
import { cn, focusRing, shellGutter } from '@/lib/utils'

export function BrandPageHeader({ children }: Readonly<{ children?: ReactNode }>) {
  return (
    <header
      className={cn(
        shellGutter,
        'relative z-20 flex items-center justify-between gap-3 pb-3 sm:pb-5',
        'pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] sm:pt-[calc(env(safe-area-inset-top,0px)+1.25rem)]',
      )}
    >
      <Link
        to="/"
        aria-label="Melofuse"
        className={cn(
          'inline-flex min-h-11 items-center rounded-control hover:brightness-110',
          focusRing,
        )}
      >
        <MelofuseLogo decorative className="sm:hidden" />
        <MelofuseLogo lockup="horizontal" decorative className="h-11 max-sm:hidden" />
      </Link>
      <div className="flex items-center gap-1">{children}</div>
    </header>
  )
}
