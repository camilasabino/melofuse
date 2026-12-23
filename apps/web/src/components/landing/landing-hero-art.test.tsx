import { render, screen } from '@testing-library/react'
import { EDITORIAL_MIX, SEED_INKS } from '@/components/brand/editorial-music'
import { LandingHeroArt } from '@/components/landing/landing-hero-art'

describe('LandingHeroArt', () => {
  it('renders the editorial tracklist as plain text with a non-affiliation caption', () => {
    render(<LandingHeroArt />)

    for (const track of EDITORIAL_MIX.tracks) {
      expect(screen.getByText(track.title, { selector: 'span' })).toBeInTheDocument()
    }
    expect(screen.getByText(/Not affiliated with the artists named/)).toBeVisible()
  })

  it('hides the decorative composition from assistive technology', () => {
    const { container } = render(<LandingHeroArt />)

    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })

  it('writes the three artists on the cassette label', () => {
    render(<LandingHeroArt />)

    expect(screen.getByText('Led Zeppelin + Muddy Waters + Etta James')).toBeInTheDocument()
  })

  it('numbers each song with the ink of its artist', () => {
    const { container } = render(<LandingHeroArt />)
    const numbers = [...container.querySelectorAll<HTMLElement>('ol li > span:first-child')]

    expect(numbers.map((number) => number.textContent)).toEqual(['1', '2', '3', '4', '5', '6'])
    expect(numbers.map((number) => number.style.backgroundColor)).toEqual(
      EDITORIAL_MIX.tracks.map((track) => SEED_INKS[track.seed]),
    )
  })
})
