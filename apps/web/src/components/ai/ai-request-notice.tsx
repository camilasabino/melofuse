import type { ReactNode } from 'react'

// The key can stay docked far from its form, so a refused request scrolls to its reason.
function reveal(node: HTMLDivElement | null) {
  if (typeof node?.scrollIntoView === 'function') {
    node.scrollIntoView({ block: 'nearest' })
  }
}

export function AiRequestNotice({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div ref={reveal} className="ai-notice">
      {children}
    </div>
  )
}
