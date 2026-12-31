import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BoardSeed } from '@/components/playlist/board-seed'
import { Mixer } from '@/components/playlist/mixer'

function seeds(count: number, onRemove = vi.fn()): BoardSeed[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `seed-${index + 1}`,
    name: `Artist ${index + 1}`,
    visual: null,
    removeLabel: `Remove Artist ${index + 1}`,
    onRemove: () => onRemove(index + 1),
  }))
}

function renderMixer(
  count: number,
  onRemove?: (position: number) => void,
  max = 10,
) {
  render(
    <Mixer
      seeds={seeds(count, onRemove ? vi.fn(onRemove) : undefined)}
      capacity={12}
      emptyHint="Search or paste up to 12 artists."
      fader={{
        id: 'songs',
        label: 'Songs per artist',
        hint: 'Up to 10 songs per artist',
        max,
        value: 4,
        valueText: '4 songs',
        adjustment: null,
        onChange: vi.fn(),
        onBlur: vi.fn(),
      }}
    />,
  )
  return document.querySelector('.mixer')
}

describe('Mixer', () => {
  it('has one channel per pick and a single fader', () => {
    renderMixer(3)

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(3)
    const fader = screen.getByRole('slider', { name: 'Songs per artist' })
    expect(fader).toHaveAttribute('aria-valuetext', '4 songs')
    expect(fader).toHaveAccessibleDescription('Up to 10 songs per artist')
  })

  it.each([
    [4, false, false],
    [5, true, false],
    [6, false, true],
    [12, false, true],
  ])('with %i picks: full is %s and sideways is %s', (count, full, sideways) => {
    const mixer = renderMixer(count)

    expect(mixer?.hasAttribute('data-full')).toBe(full)
    expect(mixer?.hasAttribute('data-sideways')).toBe(sideways)
  })

  it('removes the pick of the channel that was ejected', async () => {
    const onRemove = vi.fn()
    renderMixer(3, onRemove)

    await userEvent.click(screen.getByRole('button', { name: 'Remove Artist 2' }))

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(2)
  })

  it.each([
    [50, ['1', '10', '20', '30', '40', '50']],
    [16, ['1', '4', '8', '12', '16']],
    [10, ['1', '2', '4', '6', '8', '10']],
    [7, ['1', '2', '4', '7']],
    [4, ['1', '2', '3', '4']],
  ])('numbers a throw of %i songs without crowding its top', (max, marks) => {
    const mixer = renderMixer(3, undefined, max)

    const shown = [...(mixer?.querySelectorAll('.fader-marks > span') ?? [])]
    expect(shown.map((mark) => mark.textContent)).toEqual(marks)
  })

  it.each([
    [50, '5'],
    [25, '5'],
    [16, '2'],
    [12, '1'],
    [4, '1'],
  ])('lights a throw of %i songs with %s songs per lamp', (max, songs) => {
    const mixer = renderMixer(3, undefined, max) as HTMLElement

    expect(mixer.style.getPropertyValue('--segment-songs')).toBe(songs)
    expect(screen.getByRole('slider')).toHaveAttribute('step', '1')
  })

  it('explains itself while it is empty', () => {
    renderMixer(0)

    expect(screen.getByText('Search or paste up to 12 artists.')).toBeVisible()
    expect(screen.queryByRole('list')).toBeNull()
  })
})
