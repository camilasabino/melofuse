import { render, screen, waitFor } from '@testing-library/react'
import { Melofusing } from './melofusing'

vi.mock('./melofusing-reels', () => {
  throw new Error('chunk not available')
})

it('stays usable when the reels cannot be loaded', async () => {
  const { container } = render(
    <Melofusing
      titleId="title"
      title="Melofusing your songs"
      stage="Finding songs"
      announcement="Finding songs, 16 of 30 songs"
      progress={{ phase: 'matching_tracks', current: 16, total: 30, percent: 53 }}
      counts="songs"
      picks={['Sade']}
      onCancel={vi.fn()}
    />,
  )

  await waitFor(() =>
    expect(container.querySelector('[data-reels="missing"]')).not.toBeNull(),
  )
  expect(container.querySelector('[data-part="hub"]')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Melofusing your songs' })).toBeVisible()
  expect(screen.getByText('16 of 30 songs', { selector: 'p' })).toBeVisible()
  expect(screen.getByRole('progressbar')).toHaveAttribute('value', '53')
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
})
