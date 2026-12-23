import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/app-harness'
import { jazzTracks } from '@/test/playlist-fixtures'
import { CuratedTracks } from './curated-tracks'
import {
  DiscoverFromResultContext,
  type DiscoverFromResult,
} from './discover-from-result-context'
import { GeneratedTrackList } from './generated-track-list'
import { UNCURATED } from './track-curation'

const editing = { curation: UNCURATED, canEdit: true, onChange: () => undefined }

function renderRows(discover: DiscoverFromResult | null) {
  return renderWithProviders(
    <DiscoverFromResultContext.Provider value={discover}>
      <CuratedTracks tracks={jazzTracks} editing={editing}>
        {({ tracks, rowAction, toolbar }) => (
          <GeneratedTrackList tracks={tracks} header={toolbar} rowAction={rowAction} />
        )}
      </CuratedTracks>
    </DiscoverFromResultContext.Provider>,
  )
}

function actions() {
  return { selectTrack: vi.fn(), selectArtist: vi.fn() }
}

const firstTrigger = () =>
  screen.getByRole('button', {
    name: 'More actions for So What by Miles Davis, John Coltrane',
  })
const item = (name: string) => screen.getByRole('menuitem', { name })

describe('track Discover menu', () => {
  it('follows the menu keyboard model and returns focus', async () => {
    const user = userEvent.setup()
    renderRows(actions())
    const trigger = firstTrigger()
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    trigger.focus()
    await user.keyboard('{Enter}')

    expect(screen.getByRole('menu')).toHaveAccessibleName(
      'More actions for So What by Miles Davis, John Coltrane',
    )
    expect(trigger).toHaveAttribute('aria-controls', screen.getByRole('menu').id)
    expect(item('Discover from this song')).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(item('Discover from Miles Davis')).toHaveFocus()
    await user.keyboard('{End}')
    expect(item('Discover from John Coltrane')).toHaveFocus()
    await user.keyboard('{Home}')
    expect(item('Discover from this song')).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()

    await user.keyboard('{ArrowUp}')
    expect(item('Discover from John Coltrane')).toHaveFocus()
    await user.tab()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('reports the chosen song or artist', async () => {
    const user = userEvent.setup()
    const discover = actions()
    renderRows(discover)

    await user.click(firstTrigger())
    await user.click(item('Discover from this song'))
    await user.click(firstTrigger())
    await user.click(item('Discover from John Coltrane'))

    expect(discover.selectTrack).toHaveBeenCalledWith(jazzTracks[0])
    expect(discover.selectArtist).toHaveBeenCalledWith({
      id: 'artist-2',
      name: 'John Coltrane',
    })
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('gives the row back to the remove button while editing songs', async () => {
    const user = userEvent.setup()
    renderRows(actions())

    await user.click(screen.getByRole('button', { name: 'Edit songs' }))

    expect(screen.queryByRole('button', { name: /^More actions for/ })).toBeNull()
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(3)
  })

  it('is absent without a result to discover from', () => {
    renderRows(null)

    expect(screen.queryByRole('button', { name: /^More actions for/ })).toBeNull()
  })
})
