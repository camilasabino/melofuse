import { useEffect, useState, type RefObject } from 'react'

export function usePinned(ref: RefObject<HTMLElement | null>): boolean {
  const [isPinned, setIsPinned] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      return
    }
    let observer: IntersectionObserver | null = null

    function observe(target: HTMLElement) {
      observer?.disconnect()
      const offset = Number.parseFloat(getComputedStyle(target).top)
      if (Number.isNaN(offset)) {
        setIsPinned(false)
        return
      }
      const edge = Math.ceil(offset) + 1
      observer = new IntersectionObserver(
        ([entry]) => {
          setIsPinned(entry.intersectionRatio < 1 && entry.boundingClientRect.top < edge)
        },
        { rootMargin: `-${edge}px 0px 0px 0px`, threshold: [0, 1] },
      )
      observer.observe(target)
    }

    const start = () => observe(element)
    start()
    window.addEventListener('resize', start)

    return () => {
      window.removeEventListener('resize', start)
      observer?.disconnect()
    }
  }, [ref])

  return isPinned
}
