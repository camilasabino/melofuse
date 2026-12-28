import type { ReactNode } from 'react'

export function FuselistStatus({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <p className="text-support font-medium text-ink">{children}</p>
  )
}
