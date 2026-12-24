import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Checkbox, CheckboxIndicator } from './checkbox'

function Example({ disabled = false }: Readonly<{ disabled?: boolean }>) {
  const [checked, setChecked] = useState(false)
  return (
    <>
      <Checkbox
        id="keep"
        checked={checked}
        disabled={disabled}
        onChange={(event) => setChecked(event.target.checked)}
      />
      <label htmlFor="keep">Keep this song</label>
    </>
  )
}

describe('Checkbox', () => {
  it('stays a native checkbox named by its label', () => {
    render(<Example />)

    expect(screen.getByRole('checkbox', { name: 'Keep this song' })).not.toBeChecked()
  })

  it('toggles from its label', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(screen.getByText('Keep this song'))

    expect(screen.getByRole('checkbox', { name: 'Keep this song' })).toBeChecked()
  })

  it('is reachable and operable from the keyboard', async () => {
    const user = userEvent.setup()
    render(<Example />)
    const checkbox = screen.getByRole('checkbox', { name: 'Keep this song' })

    await user.tab()
    expect(checkbox).toHaveFocus()
    await user.keyboard(' ')
    expect(checkbox).toBeChecked()
  })

  it('ignores interaction when disabled', async () => {
    const user = userEvent.setup()
    render(<Example disabled />)
    const checkbox = screen.getByRole('checkbox', { name: 'Keep this song' })

    await user.click(checkbox)

    expect(checkbox).toBeDisabled()
    expect(checkbox).not.toBeChecked()
  })
})

describe('CheckboxIndicator', () => {
  it('draws the state without adding a second control', () => {
    const { container, rerender } = render(<CheckboxIndicator checked={false} />)
    expect(container.querySelector('svg')).not.toBeInTheDocument()

    rerender(<CheckboxIndicator checked />)

    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(container.querySelector('input')).not.toBeInTheDocument()
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})
