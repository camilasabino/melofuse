import { render, screen } from '@testing-library/react'
import {
  GenerationSubmitBar,
  GenerationWorkspace,
} from '@/components/playlist/generation-form-shared'
import { DockSummary } from '@/components/playlist/recipe-strip'

function mockScreen(docks: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: docks,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

function submitBar(disabledReason: string | null, error: string | null = null) {
  return (
    <GenerationSubmitBar
      docked
      isGenerating={false}
      disabledReason={disabledReason}
      error={error}
      idleLabel="Create Fuselist"
      busyLabel="Melofusing…"
      dockSummary={<DockSummary songs={30} />}
    />
  )
}

const dock = () => document.querySelector('[data-action-dock="compact"]')

afterEach(() => vi.unstubAllGlobals())

describe('GenerationWorkspace', () => {
  it('keeps the strip outside the board, so a dock inside it can be fixed to the screen', () => {
    render(
      <GenerationWorkspace strip={<div>strip</div>}>
        <div>form</div>
      </GenerationWorkspace>,
    )

    const board = document.querySelector('.creation-board')
    expect(board).toContainElement(screen.getByText('form'))
    expect(board).not.toContainElement(screen.getByText('strip'))
  })
})

describe('GenerationSubmitBar dock', () => {
  it('shows the song budget beside the action once it can be used', () => {
    mockScreen(true)
    render(submitBar(null))

    expect(dock()).toContainElement(screen.getByRole('button', { name: 'Create Fuselist' }))
    expect(dock()).toHaveTextContent('≈ 30')
  })

  it('shows what is missing instead of the budget while the action is off', () => {
    mockScreen(true)
    render(submitBar('Add at least one artist to continue.'))

    expect(dock()).toHaveTextContent('Add at least one artist to continue.')
    expect(dock()).not.toHaveTextContent('≈ 30')
    expect(screen.getByRole('button')).toHaveAccessibleDescription(
      'Add at least one artist to continue.',
    )
  })

  it('keeps errors out of the dock', () => {
    mockScreen(true)
    render(submitBar(null, 'Something went wrong.'))

    expect(dock()).not.toContainElement(screen.getByRole('alert'))
  })

  it('stays in the page where the strip sits beside the board', () => {
    mockScreen(false)
    render(submitBar(null))

    expect(dock()).toBeNull()
    expect(screen.queryByText('≈ 30')).toBeNull()
  })
})
