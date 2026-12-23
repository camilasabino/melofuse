import type { ReactNode } from 'react'
import { useOnScreenKeyboard } from '@/hooks/use-on-screen-keyboard'

type ActionDockProps = Readonly<{
  docked?: boolean
  children: ReactNode
}>

export function ActionDock({ docked = true, children }: ActionDockProps) {
  const keyboardOpen = useOnScreenKeyboard()

  return (
    <div data-action-dock={docked && !keyboardOpen ? '' : undefined} className="space-y-2">
      {children}
    </div>
  )
}
