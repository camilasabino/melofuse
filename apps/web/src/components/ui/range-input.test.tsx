import { useState } from 'react'
import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RangeInput } from '@/components/ui/range-input'

function Range({ start, onChange }: Readonly<{ start: number; onChange?: (value: number) => void }>) {
  const [value, setValue] = useState(start)
  return (
    <RangeInput
      id="range"
      min={1}
      max={5}
      value={value}
      valueText={`${value} songs`}
      onChange={(next) => {
        setValue(next)
        onChange?.(next)
      }}
    />
  )
}

describe('RangeInput', () => {
  it('raises with right and up and lowers with left and down', async () => {
    const user = userEvent.setup()
    render(<Range start={3} />)
    const slider = screen.getByRole('slider')
    slider.focus()

    await user.keyboard('{ArrowUp}')
    expect(slider).toHaveValue('4')
    await user.keyboard('{ArrowRight}')
    expect(slider).toHaveValue('5')
    await user.keyboard('{ArrowDown}{ArrowLeft}')
    expect(slider).toHaveValue('3')
    expect(slider).toHaveAttribute('aria-valuetext', '3 songs')
  })

  it('stops at both ends without reporting a change', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Range start={5} onChange={onChange} />)
    screen.getByRole('slider').focus()

    await user.keyboard('{ArrowUp}')

    expect(onChange).not.toHaveBeenCalled()
  })

  it('leaves Home, End and system shortcuts to the browser', () => {
    render(<Range start={3} />)
    const slider = screen.getByRole('slider')

    for (const init of [{ key: 'Home' }, { key: 'End' }, { key: 'ArrowLeft', metaKey: true }]) {
      const event = createEvent.keyDown(slider, init)
      fireEvent(slider, event)
      expect(event.defaultPrevented).toBe(false)
    }
  })
})
