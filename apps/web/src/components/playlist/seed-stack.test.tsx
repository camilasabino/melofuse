import { fireEvent, render, screen } from '@testing-library/react'
import { SeedStack } from './seed-stack'

const seeds = ['Aurora Vale', 'Low Tide', 'Marlo', 'Night Signal', 'Paper Moons', 'Quiet Harbor'].map(
  (name, index) => ({ id: `seed-${index}`, name }),
)

describe('SeedStack', () => {
  it('exposes the stack as one labelled image', () => {
    render(<SeedStack seeds={seeds} label="Seeds: Aurora Vale, Low Tide and 4 more" />)

    expect(screen.getByRole('img', { name: 'Seeds: Aurora Vale, Low Tide and 4 more' })).toBeInTheDocument()
  })

  it('shows up to the maximum and summarizes the rest', () => {
    render(<SeedStack seeds={seeds} label="Seeds" max={4} />)
    const stack = screen.getByRole('img', { name: 'Seeds' })

    expect(stack.children).toHaveLength(5)
    expect(stack).toHaveTextContent('+2')
  })

  it('omits the overflow count when every seed fits', () => {
    render(<SeedStack seeds={seeds.slice(0, 2)} label="Seeds" />)

    expect(screen.getByRole('img', { name: 'Seeds' }).children).toHaveLength(2)
  })

  it('renders a provided icon instead of an initial', () => {
    render(
      <SeedStack
        seeds={[{ id: 'g', name: 'Jazz', icon: <svg data-testid="genre-icon" /> }]}
        label="Genres"
      />,
    )

    expect(screen.getByTestId('genre-icon')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Genres' })).not.toHaveTextContent('J')
  })

  it('falls back to the initial when artwork fails to load', () => {
    const { container } = render(
      <SeedStack
        seeds={[{ id: 'sade', name: 'Sade', imageUrl: 'https://i.scdn.co/image/sade' }]}
        label="Artists"
      />,
    )

    fireEvent.error(container.querySelector('img')!)

    expect(screen.getByRole('img', { name: 'Artists' })).toHaveTextContent('S')
    expect(container.querySelector('img')).toBeNull()
  })

  it.each(['album', undefined] as const)('shows %s artwork whole, square and apart', (artwork) => {
    const { container } = render(
      <SeedStack
        seeds={[
          { id: 'a', name: 'Sade', imageUrl: 'https://i.scdn.co/image/a', artwork },
          { id: 'b', name: 'Prince', imageUrl: 'https://i.scdn.co/image/b', artwork },
        ]}
        label="Seeds"
      />,
    )

    expect(screen.getByRole('img', { name: 'Seeds' })).toHaveClass('gap-1')
    const images = container.querySelectorAll('img')
    expect(images).toHaveLength(2)
    for (const image of images) {
      expect(image).toHaveClass('aspect-square', 'object-contain')
      expect(image).not.toHaveClass('object-cover')
      expect(image.parentElement).toHaveClass('rounded-art')
      expect(image.parentElement).not.toHaveClass('rounded-full')
    }
  })

  it('shows genre stickers apart, without box, and counts the rest on a square', () => {
    const genres = ['Pop', 'Rock', 'Jazz', 'Folk', 'Blues', 'Soul'].map((name) => ({
      id: name,
      name,
      artwork: 'genre' as const,
      icon: <svg />,
    }))
    render(<SeedStack seeds={genres} label="Genres" max={4} />)
    const stack = screen.getByRole('img', { name: 'Genres' })
    const tiles = Array.from(stack.children) as HTMLElement[]
    const counter = tiles.pop()!

    expect(stack).toHaveClass('gap-1')
    expect(tiles).toHaveLength(4)
    for (const tile of tiles) {
      expect(tile).not.toHaveClass('rounded-art', 'overflow-hidden', 'bg-selected-strong')
    }
    expect(counter).toHaveTextContent('+2')
    expect(counter).toHaveClass('rounded-art')
  })
})
