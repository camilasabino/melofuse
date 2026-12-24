import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { SeedPresets } from '@/components/playlist/seed-presets'

const LONG_TITLE =
  'Piano Concerto No. 21 in C Major, K. 467 "Elvira Madigan": II. Andante'

function seed(name: string, credit?: string): BoardSeed {
  return {
    id: name,
    name,
    credit,
    visual: null,
    removeLabel: `Remove ${name}`,
    onRemove: vi.fn(),
  }
}

function renderPresets(seeds: readonly BoardSeed[]) {
  const { container } = render(<SeedPresets seeds={seeds} capacity={5} />)
  return container.querySelector('.presets')
}

describe('SeedPresets', () => {
  it('stands upright while every name is short', () => {
    expect(
      renderPresets([seed('Rain', 'Mira Vale'), seed('Orange Moon', 'Erykah Badu')]),
    ).not.toHaveAttribute('data-sideways')
  })

  it.each([
    ['title', seed(LONG_TITLE, 'Mira Vale')],
    ['credit', seed('Rain', 'Mira Vale, Saltwater Choir, Northern Arcade, Low Tide')],
  ])('turns sideways with a long %s and keeps it whole', (_, long) => {
    expect(renderPresets([seed('Cranes', 'Solange'), long])).toHaveAttribute(
      'data-sideways',
    )
    expect(screen.getByText(long.name)).toBeInTheDocument()
    expect(screen.getByText(long.credit!)).toBeInTheDocument()
  })
})
