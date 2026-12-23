import { useEffect, useState } from 'react'

const KEYBOARD_MIN_HEIGHT_PX = 150

export function useOnScreenKeyboard(): boolean {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) {
      return
    }

    const update = () => {
      const covered = window.innerHeight - viewport.height * viewport.scale
      setOpen(covered > KEYBOARD_MIN_HEIGHT_PX)
    }

    update()
    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [])

  return open
}
