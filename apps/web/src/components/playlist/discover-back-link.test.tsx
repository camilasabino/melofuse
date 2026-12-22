import { act, screen } from '@testing-library/react'
import { usePlaylistRunStore, type PlaylistRunSpec } from '@/stores/playlist-run-store'
import { renderWithProviders } from '@/test/app-harness'
import { jazzPreview } from '@/test/playlist-fixtures'
import { DiscoverBackLink } from './discover-back-link'

afterEach(() => {
  usePlaylistRunStore.getState().discard()
  sessionStorage.clear()
})

function succeededMixRun(): number {
  const spec: PlaylistRunSpec = {
    feature: 'mix',
    mode: 'spotify',
    request: {
      kind: 'genre_mix',
      genreIds: ['jazz'],
      name: '',
      description: '',
      popularity: 'balanced',
      tracksPerSeed: 1,
      orderMode: 'random',
    },
  }
  const { id } = usePlaylistRunStore.getState().begin(spec)!
  usePlaylistRunStore.getState().succeed(id, { mode: 'spotify', preview: jazzPreview() })
  return id
}

describe('DiscoverBackLink', () => {
  it('disappears once the Mix preview expires', () => {
    const runId = succeededMixRun()
    renderWithProviders(<DiscoverBackLink origin={{ kind: 'mix', runId }} />)
    expect(screen.getByRole('link', { name: 'Back to your Mix' })).toHaveAttribute(
      'href',
      '/create/mix',
    )

    act(() => usePlaylistRunStore.getState().expireUnsaved(runId))

    expect(screen.queryByRole('link')).toBeNull()
  })

  it('is absent when the Create with AI session is gone', () => {
    renderWithProviders(<DiscoverBackLink origin={{ kind: 'ai' }} />)

    expect(screen.queryByRole('link')).toBeNull()
  })
})
