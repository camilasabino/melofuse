import { render, screen } from '@testing-library/react'
import { FactRows } from './recipe-summary'

describe('FactRows', () => {
  it('renders each recipe entry as a term and its description', () => {
    render(
      <FactRows
        items={[
          { label: 'Seeds', value: '3 artists' },
          { label: 'Songs', value: '36' },
        ]}
      />,
    )

    const terms = screen.getAllByRole('term')
    const definitions = screen.getAllByRole('definition')
    expect(terms.map((term) => term.textContent)).toEqual(['Seeds', 'Songs'])
    expect(definitions.map((definition) => definition.textContent)).toEqual(['3 artists', '36'])
  })
})
