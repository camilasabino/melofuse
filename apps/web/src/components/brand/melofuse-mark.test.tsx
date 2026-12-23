import { render, screen } from '@testing-library/react'
import {
  melofuseIsotypeCuts,
  type MelofuseIsotypeCut,
} from '@/components/brand/melofuse-isotype'
import { MelofuseLogo, MelofuseMark } from '@/components/brand/melofuse-mark'
import { MELOFUSE_WORDMARK } from '@/components/brand/melofuse-wordmark'

function partsOf(cut: MelofuseIsotypeCut): string[] {
  const { leftLoop, rightLoop, crossingTape, reels } = melofuseIsotypeCuts[cut]
  return [leftLoop, rightLoop, crossingTape, reels]
}

function drawnPaths(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll('path')].map((path) => path.getAttribute('d'))
}

describe('MelofuseMark', () => {
  it.each([
    ['master', '-172 -90 344 180', '344 / 180'],
    ['small', '-172 -90 344 180', '344 / 180'],
    ['micro', '-170 -90 340 180', '340 / 180'],
  ] as const)('draws the four parts of the %s cut on its own box', (cut, viewBox, aspectRatio) => {
    const { container } = render(<MelofuseMark cut={cut} />)

    const svg = screen.getByRole('img', { name: 'Melofuse' })
    expect(svg).toHaveAttribute('viewBox', viewBox)
    expect(svg).toHaveAttribute('data-cut', cut)
    expect(svg.style.aspectRatio).toBe(aspectRatio)
    expect(svg).toHaveClass('w-auto')
    expect(drawnPaths(container)).toEqual(partsOf(cut))
  })

  it('keeps the three cuts as different drawings', () => {
    const cuts = (['master', 'small', 'micro'] as const).map((cut) => partsOf(cut).join())

    expect(new Set(cuts).size).toBe(3)
  })

  it('paints Sky and Mint loops joined by the Pink tape, with cream reels', () => {
    const { container } = render(<MelofuseMark cut="master" />)

    expect([...container.querySelectorAll('path')].map((path) => path.getAttribute('class'))).toEqual([
      'fill-way-mix',
      'fill-way-ai',
      'fill-way-discover',
      'fill-paper',
    ])
  })

  it.each([
    ['cream', 'fill-paper'],
    ['ink', 'fill-print'],
  ] as const)('uses a single ink in the %s version', (tone, fill) => {
    const { container } = render(<MelofuseMark cut="small" tone={tone} />)

    for (const path of container.querySelectorAll('path')) {
      expect(path).toHaveClass(fill)
    }
  })

  it('hides itself from assistive technology when decorative', () => {
    const { container } = render(<MelofuseMark cut="master" decorative />)

    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('MelofuseLogo', () => {
  it.each([
    ['horizontal', 'master'],
    ['horizontal-small', 'small'],
    ['stacked', 'master'],
  ] as const)('pairs the %s wordmark with the %s cut under one name', (lockup, cut) => {
    const { container } = render(<MelofuseLogo lockup={lockup} />)

    expect(screen.getAllByRole('img', { name: 'Melofuse' })).toHaveLength(1)
    expect(container.querySelector('svg')).toHaveAttribute('data-cut', cut)
    expect(drawnPaths(container)).toEqual([...partsOf(cut), MELOFUSE_WORDMARK.path])
  })

  it('uses the small lockup by default and can be decorative', () => {
    const { container } = render(<MelofuseLogo decorative />)

    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('svg')).toHaveAttribute('data-cut', 'small')
  })
})
