import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Stepper } from '@/components/ui/stepper'

function renderStepper({ start = 6, disabled = false } = {}) {
  const chosen = vi.fn()
  const submitted = vi.fn()

  function Harness() {
    const [value, setValue] = useState(start)
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submitted()
        }}
      >
        <Stepper
          id="count"
          label="Count"
          min={2}
          max={12}
          value={value}
          valueText={`Up to ${value}`}
          decreaseLabel="Less"
          increaseLabel="More"
          disabled={disabled}
          onChange={(next) => {
            chosen(next)
            setValue(next)
          }}
        />
        <button type="submit">Send</button>
      </form>
    )
  }

  render(<Harness />)
  return {
    chosen,
    submitted,
    count: screen.getByRole('spinbutton', { name: 'Count' }),
    less: screen.getByRole('button', { name: 'Less' }),
    more: screen.getByRole('button', { name: 'More' }),
  }
}

afterEach(() => vi.useRealTimers())

it('exposes the range and the spoken value', () => {
  const { count, less } = renderStepper()

  expect(count).toHaveAttribute('aria-valuemin', '2')
  expect(count).toHaveAttribute('aria-valuemax', '12')
  expect(count).toHaveAttribute('aria-valuenow', '6')
  expect(count).toHaveAttribute('aria-valuetext', 'Up to 6')
  expect(less).toHaveAttribute('aria-controls', 'count')
})

it.each([
  ['{ArrowUp}', '7'],
  ['{ArrowDown}', '5'],
  ['{PageUp}', '11'],
  ['{PageDown}', '2'],
  ['{Home}', '2'],
  ['{End}', '12'],
])('steps with %s', async (key, expected) => {
  const { count } = renderStepper()

  await userEvent.type(count, key, { skipClick: false })

  expect(count).toHaveValue(expected)
})

it.each([
  ['9', '9'],
  ['99', '12'],
  ['0', '2'],
])('commits a typed %s on Enter within the range, without submitting', async (typed, expected) => {
  const { count, submitted } = renderStepper()

  await userEvent.type(count, `${typed}{Enter}`, {
    initialSelectionStart: 0,
    initialSelectionEnd: 1,
  })

  expect(count).toHaveValue(expected)
  expect(submitted).not.toHaveBeenCalled()
})

it('commits a typed value on blur and discards it on Escape', async () => {
  const { count, chosen } = renderStepper()

  fireEvent.change(count, { target: { value: '8' } })
  fireEvent.keyDown(count, { key: 'Escape' })
  expect(count).toHaveValue('6')
  expect(chosen).not.toHaveBeenCalled()

  fireEvent.change(count, { target: { value: '3' } })
  fireEvent.blur(count)
  expect(count).toHaveValue('3')
  expect(chosen).toHaveBeenLastCalledWith(3)

  fireEvent.change(count, { target: { value: '' } })
  fireEvent.blur(count)
  expect(count).toHaveValue('3')
  expect(chosen).toHaveBeenCalledTimes(1)
})

it('steps once per click and stops at the limits', async () => {
  const { count, more, less } = renderStepper({ start: 11 })

  await userEvent.click(more)

  expect(count).toHaveValue('12')
  expect(more).toBeDisabled()
  expect(less).toBeEnabled()
})

it('repeats while a key is held and does not add a step on release', () => {
  vi.useFakeTimers()
  const { count, less } = renderStepper({ start: 12 })

  fireEvent.pointerDown(less, { button: 0 })
  expect(count).toHaveValue('12')
  act(() => vi.advanceTimersByTime(400 + 90 * 2))
  fireEvent.pointerUp(less)
  fireEvent.click(less, { detail: 1 })
  act(() => vi.advanceTimersByTime(1000))

  expect(count).toHaveValue('9')
})

it('does not change on a pointer that leaves before the hold starts', () => {
  vi.useFakeTimers()
  const { count, less, chosen } = renderStepper()

  fireEvent.pointerDown(less, { button: 0 })
  fireEvent.pointerCancel(less)
  act(() => vi.advanceTimersByTime(1000))

  expect(count).toHaveValue('6')
  expect(chosen).not.toHaveBeenCalled()
})

it('blocks the window and both keys when disabled', () => {
  const { count, less, more } = renderStepper({ disabled: true })

  expect(count).toBeDisabled()
  expect(less).toBeDisabled()
  expect(more).toBeDisabled()
})
