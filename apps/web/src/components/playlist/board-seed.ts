import type { ReactNode } from 'react'

export type BoardSeed = Readonly<{
  id: string
  name: string
  visual: ReactNode
  removeLabel: string
  onRemove: () => void
  href?: string | null
  linkLabel?: string
  credit?: string
  explicit?: boolean
}>
