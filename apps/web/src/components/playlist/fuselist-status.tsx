import type { ReactNode } from 'react'

export function FuselistStatus({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <p className="flex items-center gap-2 text-support font-medium text-ink">
      <span
        aria-hidden
        className="size-2.5 shrink-0 rounded-full border-2 border-recording forced-colors:border-[CanvasText]"
      />
      {children}
    </p>
  )
}
