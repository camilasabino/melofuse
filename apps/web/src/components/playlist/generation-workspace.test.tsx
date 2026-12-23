import { render } from '@testing-library/react'
import { GenerationWorkspace } from '@/components/playlist/generation-form-shared'

describe('GenerationWorkspace', () => {
  it('does not reserve the recipe column when the aside is collapsed', () => {
    const { container } = render(
      <GenerationWorkspace aside={null}>
        <div data-testid="result">result</div>
      </GenerationWorkspace>,
    )

    expect(container.firstElementChild).not.toHaveClass('flex')
    expect(container.querySelector('aside')).toBeNull()
  })

  it('uses the recipe column only while the aside is open', () => {
    const { container } = render(
      <GenerationWorkspace aside={<aside>recipe</aside>}>
        <div>form</div>
      </GenerationWorkspace>,
    )

    expect(container.firstElementChild).toHaveClass('flex', 'flex-wrap')
    expect(container.firstElementChild?.children).toHaveLength(2)
  })
})
