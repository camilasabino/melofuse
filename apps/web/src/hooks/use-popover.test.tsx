import { useLayoutEffect } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { usePopover } from '@/hooks/use-popover'

function Menu({ openOnCommit = false }: Readonly<{ openOnCommit?: boolean }>) {
  const { open, toggle, rootRef, triggerRef, panelRef } = usePopover()
  const navigate = useNavigate()

  useLayoutEffect(() => {
    if (openOnCommit) {
      triggerRef.current?.click()
    }
  }, [openOnCommit, triggerRef])

  return (
    <div ref={rootRef}>
      <button ref={triggerRef} type="button" aria-expanded={open} onClick={toggle}>
        Options
      </button>
      {open ? (
        <div ref={panelRef} role="menu">
          <button type="button" onClick={() => void navigate('/library')}>
            Leave
          </button>
          <button type="button" onClick={() => void navigate('/create?step=2')}>
            Stay
          </button>
        </div>
      ) : null}
    </div>
  )
}

function renderMenu(openOnCommit = false) {
  render(
    <MemoryRouter initialEntries={['/create']}>
      <Menu openOnCommit={openOnCommit} />
    </MemoryRouter>,
  )
}

describe('usePopover', () => {
  it('keeps a click that lands before the effects of the first render', () => {
    renderMenu(true)

    expect(screen.getByRole('button', { name: 'Options' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('closes when the page changes and stays open when only the search does', async () => {
    const user = userEvent.setup()
    renderMenu()
    await user.click(screen.getByRole('button', { name: 'Options' }))

    act(() => screen.getByRole('button', { name: 'Stay' }).click())
    expect(screen.getByRole('menu')).toBeInTheDocument()

    act(() => screen.getByRole('button', { name: 'Leave' }).click())
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
