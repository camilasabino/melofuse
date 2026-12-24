import { act, renderHook } from '@testing-library/react'
import type { PlaylistRunFeature } from '@/stores/playlist-run-store'
import { useSlowRunHint } from './use-slow-run-hint'

const START = new Date('2026-01-01T00:00:00.000Z').getTime()

function renderHint(feature: PlaylistRunFeature, startedAt: number | null) {
  return renderHook((props) => useSlowRunHint(feature, props.startedAt), {
    initialProps: { startedAt },
  })
}

function advance(seconds: number) {
  act(() => vi.advanceTimersByTime(seconds * 1000))
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(START)
})

afterEach(() => vi.useRealTimers())

describe('useSlowRunHint', () => {
  it('explains a Mix that keeps taking longer', () => {
    const { result } = renderHint('mix', START)
    expect(result.current).toBeNull()

    advance(29)
    expect(result.current).toBeNull()
    advance(1)
    expect(result.current).toBe('create.workingHintSlow')
    advance(45)
    expect(result.current).toBe('create.workingHintLong')
    advance(75)
    expect(result.current).toBe('create.workingHintVeryLong')
  })

  it('never talks about a mix in Discover', () => {
    const { result } = renderHint('discover', START)

    advance(149)
    expect(result.current).toBeNull()
    advance(1)
    expect(result.current).toBe('create.workingHintVeryLong')
  })

  it('counts from the start of the run when the listener comes back', () => {
    const { result } = renderHint('mix', START - 80_000)

    expect(result.current).toBe('create.workingHintLong')
  })

  it('starts over with the next run and says nothing without one', () => {
    const { result, rerender } = renderHint('mix', START)
    advance(80)
    expect(result.current).toBe('create.workingHintLong')

    rerender({ startedAt: START + 80_000 })
    expect(result.current).toBeNull()

    rerender({ startedAt: null })
    expect(result.current).toBeNull()
  })
})
