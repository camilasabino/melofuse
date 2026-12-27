import { render, screen } from '@testing-library/react'
import { PreviewStage } from '@/components/playlist/preview-stage'

describe('PreviewStage', () => {
  it('keeps identity, actions, and music in document order for keyboard readers', () => {
    render(
      <PreviewStage
        identity={<h2>Identity</h2>}
        actions={<button type="button">Save</button>}
        music={<ol aria-label='Songs in this playlist'><li>Track</li></ol>}
      />,
    )

    const stage = screen.getByRole('heading', { name: 'Identity' }).closest('div')
      ?.parentElement
    expect(stage?.textContent).toMatch(/Identity[\s\S]*Save[\s\S]*Track/)
    expect(screen.getByRole('list', { name: 'Songs in this playlist' })).toBeVisible()
  })

  it('keeps the music in place while the other parts come and go', () => {
    const music = <div data-testid="player" />
    const { rerender } = render(<PreviewStage hasPlayer identity="Ready" music={music} />)
    const player = screen.getByTestId('player')

    rerender(
      <PreviewStage
        hasPlayer
        hasNews
        identity="Expired"
        actions="Create again"
        notes="Fewer songs"
        music={music}
        recipe="Recipe"
        after="Create another"
      />,
    )

    expect(screen.getByTestId('player')).toBe(player)
  })
})
