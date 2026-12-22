import {
  CUED_PLAYBACK,
  playbackAfter,
  readPlaybackUpdate,
  startCommand,
  startRequested,
  type EmbedPlayback,
  type PlaybackReport,
} from '@/lib/embed-playback'

const DURATION_MS = 29_780

function report(values: Partial<PlaybackReport> = {}): PlaybackReport {
  return {
    isPaused: false,
    isBuffering: false,
    position: 0,
    duration: DURATION_MS,
    ...values,
  }
}

function after(
  playback: EmbedPlayback,
  ...reports: Partial<PlaybackReport>[]
): EmbedPlayback {
  return reports.reduce<EmbedPlayback>(
    (current, values) => playbackAfter(current, report(values)),
    playback,
  )
}

const requested = startRequested(CUED_PLAYBACK, 'play')
const playing = after(requested, { position: 1_000 })

describe('embed playback', () => {
  it('stays starting through the paused and buffering reports of a slow Safari start', () => {
    const waiting = after(
      requested,
      { isPaused: true },
      { isPaused: true, isBuffering: true },
      { isPaused: true },
    )

    expect(waiting.phase).toBe('starting')
    expect(after(waiting, { position: 737 }).phase).toBe('playing')
  })

  it('does not claim playback until the position moves', () => {
    const accepted = after(requested, {}, { isBuffering: true })

    expect(accepted.phase).toBe('starting')
    expect(after(accepted, { position: 24 }).phase).toBe('playing')
  })

  it('reads a pause while the song was starting as a pause', () => {
    expect(after(requested, {}, { isPaused: true }).phase).toBe('paused')
  })

  it('pauses and resumes from the same position', () => {
    const paused = after(playing, { isPaused: true, position: 5_746 })

    expect(paused.phase).toBe('paused')
    expect(startCommand(paused)).toBe('resume')
    expect(startRequested(paused, 'resume').position).toBe(5_746)
  })

  it('plays a cued or ended song from the start', () => {
    const ended = after(playing, { position: DURATION_MS })

    expect(startCommand(CUED_PLAYBACK)).toBe('play')
    expect(startCommand(ended)).toBe('play')
  })

  it('ends when the position reaches the duration', () => {
    expect(after(playing, { position: DURATION_MS - 1 }).phase).toBe('playing')
    expect(after(playing, { position: DURATION_MS }).phase).toBe('ended')
  })

  it('stays ended on a repeated end report', () => {
    const ended = after(playing, { position: DURATION_MS })

    expect(after(ended, { position: DURATION_MS })).toBe(ended)
    expect(after(ended, { position: 900 }).phase).toBe('playing')
  })

  it('ends when the song falls back to paused at 0 after its last seconds', () => {
    const ending = after(playing, { position: DURATION_MS - 200 })

    expect(after(ending, { isPaused: true }).phase).toBe('ended')
  })

  it('never ends on a pause before the end', () => {
    const ending = after(playing, { position: DURATION_MS - 200 })
    const paused = after(ending, {
      isPaused: true,
      position: DURATION_MS - 100,
    })

    expect(paused).toMatchObject({ phase: 'paused', isEnding: false })
    expect(after(playing, { isPaused: true }).phase).toBe('paused')
    expect(after(paused, { isPaused: true, position: DURATION_MS }).phase).toBe(
      'paused',
    )
  })

  it('ignores reports that are not about a track', () => {
    expect(readPlaybackUpdate(undefined)).toBeNull()
    expect(readPlaybackUpdate({ playingURI: '', isBuffering: true })).toBeNull()
  })
})
