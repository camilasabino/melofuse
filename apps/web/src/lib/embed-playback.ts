export type PlaybackPhase =
  | 'cued'
  | 'starting'
  | 'playing'
  | 'paused'
  | 'blocked'
  | 'ended'

export type PlaybackReport = Readonly<{
  isPaused: boolean
  isBuffering: boolean
  position: number
  duration: number
}>

export type EmbedPlayback = Readonly<{
  phase: PlaybackPhase
  position: number
  isAccepted: boolean
  isEnding: boolean
}>

export type StartCommand = 'play' | 'resume'

const END_WINDOW_MS = 1_500

export const CUED_PLAYBACK: EmbedPlayback = {
  phase: 'cued',
  position: 0,
  isAccepted: false,
  isEnding: false,
}

// The embed's play() restarts from 0, even on a paused song; only resume() keeps the position.
export function startCommand({ phase, position }: EmbedPlayback): StartCommand {
  return phase !== 'ended' && position > 0 ? 'resume' : 'play'
}

export function startRequested(
  playback: EmbedPlayback,
  command: StartCommand,
): EmbedPlayback {
  return {
    ...CUED_PLAYBACK,
    phase: 'starting',
    position: command === 'resume' ? playback.position : 0,
  }
}

export function endedPlayback(playback: EmbedPlayback): EmbedPlayback {
  return { ...playback, phase: 'ended', isEnding: false }
}

function isAdvancing(report: PlaybackReport): boolean {
  return !report.isPaused && !report.isBuffering
}

// The iFrame API has no "ended" event. A finished song reports position == duration,
// or falls back to paused at 0 right after its last seconds.
function hasReachedEnd(
  playback: EmbedPlayback,
  report: PlaybackReport,
): boolean {
  if (playback.phase !== 'playing' || report.isBuffering) {
    return false
  }
  if (report.duration > 0 && report.position >= report.duration) {
    return true
  }
  return playback.isEnding && report.isPaused && report.position === 0
}

function phaseAfter(
  playback: EmbedPlayback,
  report: PlaybackReport,
): PlaybackPhase {
  if (report.isBuffering) {
    return playback.phase
  }
  if (report.isPaused) {
    const hadStarted =
      playback.phase === 'playing' ||
      (playback.phase === 'starting' && playback.isAccepted)
    return hadStarted ? 'paused' : playback.phase
  }
  if (report.position > 0 || playback.phase === 'playing') {
    return 'playing'
  }
  return 'starting'
}

export function playbackAfter(
  playback: EmbedPlayback,
  report: PlaybackReport,
): EmbedPlayback {
  if (hasReachedEnd(playback, report)) {
    return endedPlayback({ ...playback, position: report.position })
  }

  const isReplay = isAdvancing(report) && report.position < report.duration
  if (playback.phase === 'ended' && !isReplay) {
    return playback
  }

  const phase = phaseAfter(playback, report)
  return {
    phase,
    position: report.position,
    isAccepted: playback.isAccepted || isAdvancing(report),
    isEnding:
      phase === 'playing' &&
      isAdvancing(report) &&
      report.duration > 0 &&
      report.duration - report.position <= END_WINDOW_MS,
  }
}

export function readPlaybackUpdate(
  data: Readonly<Record<string, unknown>> | undefined,
): Readonly<{ trackUri: string; report: PlaybackReport }> | null {
  const trackUri = data?.playingURI
  if (typeof trackUri !== 'string' || !trackUri.startsWith('spotify:track:')) {
    return null
  }

  return {
    trackUri,
    report: {
      isPaused: data?.isPaused === true,
      isBuffering: data?.isBuffering === true,
      position: typeof data?.position === 'number' ? data.position : 0,
      duration: typeof data?.duration === 'number' ? data.duration : 0,
    },
  }
}
