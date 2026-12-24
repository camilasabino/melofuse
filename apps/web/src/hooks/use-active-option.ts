import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'

type ActiveOption = Readonly<{ index: number; by: 'keyboard' | 'pointer' }>

const NONE: ActiveOption = { index: -1, by: 'pointer' }

/**
 * The one highlighted row of an option list, and who put it there. Rows carry `data-row`;
 * the returned props go on the element that scrolls them.
 */
export function useActiveOption({
  optionId,
  isSelectable,
}: Readonly<{
  optionId: (index: number) => string
  isSelectable: (index: number) => boolean
}>) {
  const [active, setActive] = useState(NONE)
  const pointerDrives = useRef(false)
  const lastPointer = useRef('')

  // Only the keyboard scrolls the list: scrolling after the pointer moves another row under it.
  useEffect(() => {
    if (active.by !== 'keyboard' || active.index < 0) {
      return
    }
    const option = document.getElementById(optionId(active.index))
    if (typeof option?.scrollIntoView === 'function') {
      option.scrollIntoView({ block: 'nearest' })
    }
  }, [active, optionId])

  const reset = useCallback(() => {
    pointerDrives.current = false
    setActive(NONE)
  }, [])

  function moveByKeyboard(next: (current: number) => number) {
    pointerDrives.current = false
    setActive((current) => ({ index: next(current.index), by: 'keyboard' }))
  }

  function pointAt(target: EventTarget) {
    const row = target instanceof Element ? target.closest('[data-row]') : null
    if (!row) {
      return
    }
    const index = Number(row.getAttribute('data-row'))
    const next: ActiveOption = isSelectable(index) ? { index, by: 'pointer' } : NONE
    setActive((current) =>
      current.index === next.index && current.by === next.by ? current : next,
    )
  }

  const listProps = {
    onPointerMove(event: PointerEvent) {
      // WebKit reports a move when the content scrolls under a still pointer.
      const position = `${event.clientX},${event.clientY}`
      if (event.pointerType === 'touch' || position === lastPointer.current) {
        return
      }
      lastPointer.current = position
      pointerDrives.current = true
      pointAt(event.target)
    },
    onWheel() {
      pointerDrives.current = true
    },
    onPointerOver(event: PointerEvent) {
      if (pointerDrives.current && event.pointerType !== 'touch') {
        pointAt(event.target)
      }
    },
    onPointerLeave() {
      setActive((current) => (current.by === 'pointer' ? NONE : current))
    },
  }

  return { active, moveByKeyboard, reset, listProps }
}
