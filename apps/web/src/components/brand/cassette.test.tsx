import { render, screen } from '@testing-library/react'
import { Cassette } from '@/components/brand/cassette'

function packRadii(container: HTMLElement): number[] {
  return [...container.querySelectorAll('g[clip-path] circle')].map((circle) =>
    Number(circle.getAttribute('r')),
  )
}

describe('Cassette', () => {
  it('hides the drawing and keeps what is written on the label readable', () => {
    const { container } = render(<Cassette label="mix">Mix</Cassette>)

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Mix')).toBeVisible()
  })

  it('moves tape from the left reel to the right one', () => {
    const start = packRadii(render(<Cassette label="raw" rightReelShare={0} />).container)
    const end = packRadii(render(<Cassette label="raw" rightReelShare={1} />).container)

    expect(start[0]).toBeGreaterThan(start[1])
    expect(end).toEqual([...start].reverse())
  })

  it('keeps the packs inside the reels when the share is out of range', () => {
    const over = packRadii(render(<Cassette label="raw" rightReelShare={3} />).container)
    const end = packRadii(render(<Cassette label="raw" rightReelShare={1} />).container)

    expect(over).toEqual(end)
  })

  it('turns the hubs only when asked, and never with reduced motion', () => {
    const still = render(<Cassette label="ai" />).container
    const turning = render(<Cassette label="ai" turning />).container

    expect(still.querySelector('.motion-safe\\:animate-hub')).toBeNull()
    expect(turning.querySelectorAll('[data-part="hub"].motion-safe\\:animate-hub')).toHaveLength(2)
  })
})
