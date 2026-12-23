import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { GenerationProgress } from '@melofuse/contracts'
import { Melofusing } from './melofusing'

const PICKS = ['Sade', 'Björk']

function matching(current: number, total = 30): GenerationProgress {
  return { phase: 'matching_tracks', current, total, percent: 53 }
}

function scene(overrides: Partial<Parameters<typeof Melofusing>[0]> = {}) {
  return (
    <Melofusing
      titleId="title"
      title="Melofusing your songs"
      stage="Finding songs"
      announcement="Finding songs, 16 of 30 songs"
      progress={matching(16)}
      counts="songs"
      picks={PICKS}
      {...overrides}
    />
  )
}

function rings(container: HTMLElement) {
  return [...container.querySelectorAll('[data-part="ring"]')]
}

async function reelsOf(container: HTMLElement) {
  await vi.waitFor(() =>
    expect(container.querySelectorAll('[data-part="hub"]')).toHaveLength(2),
  )
}

describe('Melofusing', () => {
  it('draws one ring per song found, in the inks of the picks', async () => {
    const { container, rerender } = render(scene({ progress: matching(3) }))
    await reelsOf(container)

    expect(rings(container).map((ring) => ring.getAttribute('stroke'))).toEqual([
      'var(--color-seed-1)',
      'var(--color-seed-2)',
      'var(--color-seed-1)',
    ])

    rerender(scene({ progress: matching(4) }))
    expect(rings(container)).toHaveLength(4)
  })

  it.each([
    ['the server has sent nothing', null],
    [
      'the picks are still being read',
      { phase: 'resolving_seeds', current: 2, total: 3, percent: 4 } as const,
    ],
  ])('draws no song while %s', async (_label, progress) => {
    const { container } = render(scene({ progress }))
    await reelsOf(container)

    expect(rings(container)).toHaveLength(0)
    expect(screen.queryByText(/of 30 songs/, { selector: 'p' })).toBeNull()
  })

  it('leaves the progress bar without a value until the server sends one', () => {
    const { rerender } = render(scene({ progress: null }))
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('value')

    rerender(scene())
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '53')
  })

  it('writes every pick and keeps the drawing away from assistive technology', async () => {
    const { container } = render(scene())
    await reelsOf(container)

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(PICKS)
    for (const part of container.querySelectorAll('svg')) {
      expect(part.closest('[aria-hidden]')).not.toBeNull()
    }
  })

  it('offers Cancel only when there is something to cancel', async () => {
    const onCancel = vi.fn()
    const { rerender } = render(scene())
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()

    rerender(scene({ onCancel }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })
})
