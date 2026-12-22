import { interruptionRetryAt } from '@/lib/spotify-preview-interruption'
import { canRetryGeneration } from '@/lib/generation-failure'
import {
  runDiscoverGeneration,
  runMixGeneration,
  type GenerationOutcome,
} from '@/lib/playlist-generation'
import {
  hasUnsavedPreview,
  isUnsavedSave,
  isRunBusy,
  usePlaylistRunStore,
  type PlaylistRunSpec,
} from '@/stores/playlist-run-store'
import type { GenerationProgressHandler } from '@/lib/generation-stream'

export type StartResult = 'started' | 'blocked' | 'needs_confirmation'

function runGeneration(
  spec: PlaylistRunSpec,
  onProgress: GenerationProgressHandler,
  signal: AbortSignal,
  retryPreviewId?: string,
): Promise<GenerationOutcome> {
  const { mode } = spec
  if (spec.feature === 'mix') {
    return runMixGeneration({ mode, request: spec.request, onProgress, signal, retryPreviewId })
  }
  return runDiscoverGeneration({ mode, request: spec.request, onProgress, signal })
}

async function executeRun(
  spec: PlaylistRunSpec,
  id: number,
  signal: AbortSignal,
  retryPreviewId?: string,
): Promise<void> {
  try {
    const outcome = await runGeneration(
      spec,
      (progress) => usePlaylistRunStore.getState().reportProgress(id, progress),
      signal,
      retryPreviewId,
    )
    usePlaylistRunStore.getState().succeed(id, outcome)
  } catch (error) {
    usePlaylistRunStore.getState().fail(id, error)
  }
}

export function replacesCurrentResult(spec: PlaylistRunSpec): boolean {
  const { run } = usePlaylistRunStore.getState()
  if (run?.status.phase !== 'succeeded') {
    return false
  }
  if (spec.mode === 'spotify') {
    return hasUnsavedPreview(run)
  }
  return run.status.outcome.mode === 'guest'
}

export function startPlaylistRun(
  spec: PlaylistRunSpec,
  options: { confirmedReplacement?: boolean } = {},
): StartResult {
  const { run } = usePlaylistRunStore.getState()
  if (isRunBusy(run)) {
    return 'blocked'
  }
  const previous =
    spec.mode === 'spotify' &&
    spec.request.kind === 'artist_mix' &&
    run?.status.phase === 'succeeded' &&
    run.status.outcome.mode === 'spotify' &&
    run.status.spotify &&
    isUnsavedSave(run.status.spotify.save) &&
    run.status.outcome.preview.interruption
      ? run.status.outcome.preview
      : null
  if (previous && (interruptionRetryAt(previous.interruption) ?? 0) > Date.now()) {
    return 'blocked'
  }
  if (!options.confirmedReplacement && replacesCurrentResult(spec)) {
    return 'needs_confirmation'
  }
  const started = usePlaylistRunStore.getState().begin(spec)
  if (!started) {
    return 'blocked'
  }
  void executeRun(spec, started.id, started.signal, previous?.previewId)
  return 'started'
}

export function rerunPlaylistRun(): boolean {
  const { run } = usePlaylistRunStore.getState()
  if (!run || run.status.phase === 'active') {
    return false
  }
  if (run.status.phase === 'failed' && !canRetryGeneration(run.status.error)) {
    return false
  }
  if (run.status.phase === 'succeeded') {
    const session = run.status.spotify
    const canRetryInterruption = session &&
      isUnsavedSave(session.save) &&
      run.status.outcome.mode === 'spotify' &&
      run.status.outcome.preview.interruption
    if (session && session.save.phase !== 'expired' && !canRetryInterruption) {
      return false
    }
  }
  return startPlaylistRun(run.spec, { confirmedReplacement: true }) === 'started'
}
