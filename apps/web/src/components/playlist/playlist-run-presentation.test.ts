import { jazzPreview, publishedDestination } from '@/test/playlist-fixtures'
import { usePlaylistRunStore, type PlaylistRunSpec } from '@/stores/playlist-run-store'
import { describeRun } from './playlist-run-presentation'

const spec: PlaylistRunSpec = {
  feature: 'mix',
  mode: 'spotify',
  request: {
    kind: 'genre_mix',
    name: 'Jazz',
    description: '',
    genreIds: ['jazz'],
    popularity: 'balanced',
    tracksPerSeed: 1,
    orderMode: 'random',
  },
}

const store = usePlaylistRunStore.getState

function lamp() {
  return describeRun(store().run!, (key) => key).lamp
}

afterEach(() => store().discard())

describe('describeRun lamp', () => {
  it('follows a run from recording to saved', () => {
    const { id } = store().begin(spec)!
    expect(lamp()).toBe('recording')

    store().succeed(id, { mode: 'spotify', preview: jazzPreview() })
    expect(lamp()).toBe('ready')

    store().beginSave(id)
    expect(lamp()).toBe('saving')

    store().settleSave(id, publishedDestination)
    expect(lamp()).toBe('saved')
  })

  it('goes out when the run fails', () => {
    const { id } = store().begin(spec)!
    store().fail(id, new Error('provider down'))

    expect(lamp()).toBe('failed')
  })
})
