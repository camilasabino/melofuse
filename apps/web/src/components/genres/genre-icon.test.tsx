import { render } from '@testing-library/react'
import { DRAWINGS, genreArt } from '@/components/genres/art/genre-art'
import type { GenreFamily } from '@/components/genres/genre-families'
import { GenreIcon } from '@/components/genres/genre-icon'

describe('GenreIcon', () => {
  it('draws the family of the genre in the seed ink, hidden from screen readers', () => {
    const { container } = render(<GenreIcon name="folk metal" ink="var(--color-seed-3)" />)
    const sticker = container.querySelector('.genre-sticker')!

    expect(sticker).toHaveAttribute('data-family', 'metal')
    expect(sticker).toHaveAttribute('aria-hidden', 'true')
    expect(sticker.getAttribute('style')).toContain('--sticker-ink: var(--color-seed-3)')
    expect(sticker.querySelector('.sticker-line')).toBeInTheDocument()
  })

  it('prints a complete, stable drawing for every family', () => {
    for (const family of Object.keys(DRAWINGS) as GenreFamily[]) {
      const parts = genreArt(family)

      expect(parts).toHaveLength(DRAWINGS[family].length)
      for (const { d } of parts) {
        expect(d).toMatch(/^M[-\d. MCZ]+$/)
      }
    }
  })
})
