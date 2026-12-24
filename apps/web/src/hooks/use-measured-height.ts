import { useEffect, useState, type RefObject } from 'react'

export function useMeasuredHeight(
  ref: RefObject<HTMLElement | null>,
  estimate: number,
  frozen = false,
): number {
  const [height, setHeight] = useState(estimate)

  useEffect(() => {
    const element = ref.current
    if (frozen || !element || typeof ResizeObserver === 'undefined') {
      return
    }
    const observer = new ResizeObserver(() => {
      setHeight(element.offsetHeight || estimate)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, estimate, frozen])

  return height
}
