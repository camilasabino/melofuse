import { useEffect, type RefObject } from 'react'

const BELOW_THE_SCREEN_PX = 100_000

// Reports true once the end of the deck has scrolled up to the bottom of the pinned player.
export function useDocked(
  playerRef: RefObject<HTMLElement | null>,
  deckEndRef: RefObject<HTMLElement | null>,
  restingHeight: number,
  onChange: (isDocked: boolean) => void,
): void {
  useEffect(() => {
    const player = playerRef.current
    const deckEnd = deckEndRef.current
    if (!player || !deckEnd || typeof IntersectionObserver === 'undefined') {
      return
    }
    let observer: IntersectionObserver | null = null

    function observe(target: HTMLElement, pinned: HTMLElement) {
      observer?.disconnect()
      const { position, top } = getComputedStyle(pinned)
      const offset = Number.parseFloat(top)
      if (position !== 'sticky' || Number.isNaN(offset)) {
        onChange(false)
        return
      }
      const edge = Math.round(offset + restingHeight)
      observer = new IntersectionObserver(
        ([entry]) => onChange(!entry.isIntersecting),
        { rootMargin: `-${edge}px 0px ${BELOW_THE_SCREEN_PX}px 0px` },
      )
      observer.observe(target)
    }

    const start = () => observe(deckEnd, player)
    start()
    window.addEventListener('resize', start)

    return () => {
      window.removeEventListener('resize', start)
      observer?.disconnect()
    }
  }, [playerRef, deckEndRef, restingHeight, onChange])
}
