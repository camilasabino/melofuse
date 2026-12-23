import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useOnScreenKeyboard } from '@/hooks/use-on-screen-keyboard'
import { useSavePanelBeside } from '@/hooks/use-save-panel-beside'

const ROOM_FOR_A_COMPACT_DOCK = '(min-height: 20rem)'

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

// Some browsers still fix a dock to its size container, so this one leaves the Fuselist.
export function CompactActionDock({ children }: Readonly<{ children: ReactNode }>) {
  const keyboardOpen = useOnScreenKeyboard()
  const hasRoom = useMediaQuery(ROOM_FOR_A_COMPACT_DOCK)
  const isPanelBeside = useSavePanelBeside()
  const isDocked = hasRoom && !isPanelBeside && !keyboardOpen
  const main = isDocked ? document.getElementById('main-content') : null

  if (!main) {
    return <div className="space-y-2">{children}</div>
  }
  return createPortal(
    <div data-action-dock="compact" className="space-y-1.5">
      {children}
    </div>,
    main,
  )
}
