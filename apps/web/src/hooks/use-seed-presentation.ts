import { useRef, useState, type RefObject } from 'react'
import { scrollIntoViewRespectingMotion } from '@/hooks/use-generation-settings-collapse'

export function useSeedPresentation(settingsRef: RefObject<HTMLElement | null>) {
  const [announcement, setAnnouncement] = useState('')
  const chipRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  function present(message: string, hasResult: boolean) {
    setAnnouncement('')
    window.requestAnimationFrame(() => {
      setAnnouncement(message)
      if (hasResult) {
        scrollIntoViewRespectingMotion(settingsRef.current)
      }
      const target = chipRef.current ?? headingRef.current
      target?.focus({ preventScroll: hasResult })
    })
  }

  function clearAnnouncement() {
    setAnnouncement('')
  }

  return { announcement, chipRef, headingRef, present, clearAnnouncement }
}
