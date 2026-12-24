import type { useT } from '@/i18n/use-t'
import type { RunLampState } from '@/components/playlist/run-lamp'
import type { MessageKey } from '@/i18n/messages'
import { outcomePlaylist } from '@/lib/playlist-generation'
import type {
  PlaylistRun,
  PlaylistRunFeature,
  SpotifySession,
} from '@/stores/playlist-run-store'

import {
  generationFormCopy,
  phaseMessageKey,
  PLAYLIST_RUN_COPY,
} from './playlist-run-copy'

export type RunPresentation = {
  title: MessageKey
  action: MessageKey
  detail: string | null
  progress: boolean
  isFailure: boolean
  lamp: RunLampState
}

function describeSpotifyRun(
  session: SpotifySession,
  copy: (typeof PLAYLIST_RUN_COPY)[PlaylistRunFeature],
  detail: string | null,
): RunPresentation {
  const { save } = session
  switch (save.phase) {
    case 'saving':
      return {
        title: copy.saving,
        action: 'runStatus.viewProgress',
        detail,
        progress: true,
        isFailure: false,
        lamp: 'saving',
      }
    case 'reconciling':
      return {
        title: copy.confirming,
        action: 'runStatus.viewProgress',
        detail,
        progress: true,
        isFailure: false,
        lamp: 'saving',
      }
    case 'settled':
      return save.destination.status === 'published'
        ? {
            title: copy.saved,
            action: 'runStatus.viewPlaylist',
            detail,
            progress: false,
            isFailure: false,
            lamp: 'saved',
          }
        : {
            title: copy.incomplete,
            action: 'runStatus.viewDetails',
            detail,
            progress: false,
            isFailure: true,
            lamp: 'failed',
          }
    case 'expired':
      return {
        title: copy.expired,
        action: 'runStatus.viewDetails',
        detail: null,
        progress: false,
        isFailure: true,
        lamp: 'expired',
      }
    case 'idle':
    case 'failed':
      return {
        title: copy.preview,
        action: 'runStatus.viewPreview',
        detail,
        progress: false,
        isFailure: false,
        lamp: 'ready',
      }
  }
}

export function describeRun(
  run: PlaylistRun,
  t: ReturnType<typeof useT>,
): RunPresentation {
  const copy = PLAYLIST_RUN_COPY[run.spec.feature]
  const { status } = run
  if (status.phase === 'active') {
    const { progress } = status
    const hint = generationFormCopy(run.spec.mode, run.spec.feature).workingHint
    return {
      title: copy.active,
      action: 'runStatus.viewProgress',
      detail: progress
        ? `${t(phaseMessageKey(progress.phase))} · ${progress.percent}%`
        : t(hint),
      progress: true,
      isFailure: false,
      lamp: 'recording',
    }
  }
  if (status.phase === 'succeeded') {
    const detail =
      status.spotify?.title.trim() || outcomePlaylist(status.outcome)?.name || null
    if (status.spotify) {
      return describeSpotifyRun(status.spotify, copy, detail)
    }
    return {
      title: copy.succeeded,
      action: 'runStatus.viewPlaylist',
      detail,
      progress: false,
      isFailure: false,
      lamp: 'ready',
    }
  }
  return {
    title: copy.failed,
    action: 'runStatus.viewDetails',
    detail: null,
    progress: false,
    isFailure: true,
    lamp: 'failed',
  }
}
