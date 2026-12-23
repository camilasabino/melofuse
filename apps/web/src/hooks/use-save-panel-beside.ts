import { createContext, use, useLayoutEffect, useState, type RefObject } from 'react'

export const SavePanelBesideContext = createContext(false)

export function useSavePanelBeside(): boolean {
  return use(SavePanelBesideContext)
}

// The container query that draws the third column is the only place its width is declared.
export function useMeasuredSavePanelBeside(
  stageRef: RefObject<HTMLElement | null>,
  hasPlayer: boolean,
): boolean {
  const [isBeside, setIsBeside] = useState(false)

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) {
      return
    }
    const measure = () => {
      setIsBeside(getComputedStyle(stage).getPropertyValue('--save-panel-beside').trim() === '1')
    }

    measure()
    if (typeof ResizeObserver === 'undefined') {
      return
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [stageRef, hasPlayer])

  return isBeside
}
