import { interruptionRetryAt, type InterruptedPreviewConfirmation } from '@/lib/spotify-preview-interruption'
import { create } from 'zustand'
import {
  PLAYLIST_NAME_MAX_LENGTH,
  type LatestSpotifyPreviewDto,
  type PlaylistTransferDto,
  type SpotifyDestinationDto,
  type TrackSelection,
} from '@melofuse/contracts'
import {
  UNCURATED,
  trackSelectionOf,
  type TrackCuration,
} from '@/components/playlist/track-curation'
import type {
  GenerateDiscoverRequest,
  GenerateMixRequest,
  GenerationProgress,
} from '@/lib/api'
import type { AppMode } from '@/lib/capabilities'
import type {
  GenerationOutcome,
  SpotifyGenerationOutcome,
} from '@/lib/playlist-generation'

export type PlaylistRunFeature = 'mix' | 'discover'

export type PlaylistRunSpec = {
  mode: AppMode
} & (
  | { feature: 'mix'; request: GenerateMixRequest }
  | { feature: 'discover'; request: GenerateDiscoverRequest }
)

export type SettledSpotifyDestination = Exclude<
  SpotifyDestinationDto,
  { status: 'publishing' }
>

export type SpotifySaveState =
  | { phase: 'idle' }
  | { phase: 'saving' }
  | { phase: 'reconciling'; exhausted: boolean }
  | { phase: 'failed'; error: unknown; retryAt: number | null }
  | { phase: 'settled'; destination: SettledSpotifyDestination }
  | { phase: 'expired'; mayHaveSaved: boolean; lostEarly?: true }

export type SpotifySession = {
  title: string
  coverOption: boolean
  coverRenderFailed: boolean
  hadSaveAttempt: boolean
  generationError: unknown
  save: SpotifySaveState
}

export type PreviousPreview = {
  spec: PlaylistRunSpec
  outcome: SpotifyGenerationOutcome
  spotify: SpotifySession
  curation: TrackCuration
}

export type PlaylistRunStatus =
  | {
      phase: 'active'
      startedAt: number
      progress: GenerationProgress | null
      previous: PreviousPreview | null
    }
  | {
      phase: 'succeeded'
      outcome: GenerationOutcome
      transfer: PlaylistTransferDto | null
      spotify: SpotifySession | null
      curation: TrackCuration
    }
  | { phase: 'failed'; error: unknown }

export type PlaylistRun = {
  id: number
  spec: PlaylistRunSpec
  status: PlaylistRunStatus
  seen: boolean
}

export type ReturnTarget = { runId: number; search: string }

export type SaveStart = {
  previewId: string
  title: string
  coverOption: boolean
  trackSelection: TrackSelection
  confirmInterruptedTrackCount?: number
  signal: AbortSignal
}

type PlaylistRunState = {
  lastId: number
  run: PlaylistRun | null
  controller: AbortController | null
  saveController: AbortController | null
  restoreController: AbortController | null
  returnTarget: ReturnTarget | null
  resumeOffer: LatestSpotifyPreviewDto | null
  offerResume: (offer: LatestSpotifyPreviewDto) => void
  withdrawResumeOffer: () => void
  keepForReturn: (target: ReturnTarget) => void
  begin: (spec: PlaylistRunSpec) => { id: number; signal: AbortSignal } | null
  reportProgress: (id: number, progress: GenerationProgress) => void
  succeed: (id: number, outcome: GenerationOutcome) => boolean
  fail: (id: number, error: unknown) => boolean
  cancel: (id: number) => 'restored' | 'cleared' | 'ignored'
  attachTransfer: (
    id: number,
    transfer: PlaylistTransferDto,
    preparedFor: TrackCuration,
  ) => void
  setCuration: (id: number, curation: TrackCuration) => void
  restore: (
    spec: PlaylistRunSpec,
    outcome: GenerationOutcome,
    transfer: PlaylistTransferDto | null,
    curation: TrackCuration,
  ) => boolean
  beginRestore: () => AbortSignal
  abortRestore: () => void
  restoreSpotify: (
    spec: PlaylistRunSpec,
    outcome: SpotifyGenerationOutcome,
    session: SpotifySession,
    curation: TrackCuration,
    options?: { seen: boolean },
  ) => boolean
  setTitle: (id: number, title: string) => void
  setCoverOption: (id: number, coverOption: boolean) => void
  markCoverRenderFailed: (id: number) => void
  beginSave: (id: number, confirmation?: InterruptedPreviewConfirmation) => SaveStart | null
  beginReconcile: (id: number) => AbortSignal | null
  pauseReconcile: (id: number) => void
  settleSave: (
    id: number,
    destination: SettledSpotifyDestination,
    publishedName?: string,
  ) => boolean
  failSave: (id: number, error: unknown, retryAt: number | null) => boolean
  expireUnsaved: (id: number) => void
  markUnavailable: (id: number, mayHaveSaved: boolean) => void
  markSeen: (id: number) => void
  discard: () => void
}

export function isUnsavedSave(save: SpotifySaveState): boolean {
  return save.phase === 'idle' || save.phase === 'failed'
}

export function isSaveInFlight(save: SpotifySaveState): boolean {
  return save.phase === 'saving' || save.phase === 'reconciling'
}

export function spotifySessionOf(run: PlaylistRun | null): SpotifySession | null {
  return run?.status.phase === 'succeeded' ? run.status.spotify : null
}

export function isRunBusy(run: PlaylistRun | null): boolean {
  if (!run) {
    return false
  }
  if (run.status.phase === 'active') {
    return true
  }
  const session = spotifySessionOf(run)
  return session !== null && isSaveInFlight(session.save)
}

export function isCurationEditable(run: PlaylistRun | null): boolean {
  if (run?.status.phase !== 'succeeded') {
    return false
  }
  const session = run.status.spotify
  return session === null || isUnsavedSave(session.save)
}

export function hasUnsavedPreview(run: PlaylistRun | null): boolean {
  const session = spotifySessionOf(run)
  return session !== null && isUnsavedSave(session.save)
}

export function newSpotifySession(title: string): SpotifySession {
  return {
    title,
    coverOption: true,
    coverRenderFailed: false,
    hadSaveAttempt: false,
    generationError: null,
    save: { phase: 'idle' },
  }
}

export function isValidTitle(title: string): boolean {
  const trimmed = title.trim()
  return trimmed.length > 0 && trimmed.length <= PLAYLIST_NAME_MAX_LENGTH
}

function isActiveRun(run: PlaylistRun | null, id: number): run is PlaylistRun {
  return run?.id === id && run.status.phase === 'active'
}

function isLive(expiresAt: string, now = Date.now()): boolean {
  const expiry = Date.parse(expiresAt)
  return Number.isFinite(expiry) && expiry > now
}

function capturePrevious(
  run: PlaylistRun | null,
  next: PlaylistRunSpec,
): PreviousPreview | null {
  if (
    run?.status.phase !== 'succeeded' ||
    run.spec.mode !== 'spotify' ||
    run.spec.feature !== next.feature ||
    run.status.outcome.mode !== 'spotify' ||
    !run.status.spotify ||
    !isUnsavedSave(run.status.spotify.save) ||
    !run.status.outcome.preview.playlist ||
    !isLive(run.status.outcome.preview.expiresAt)
  ) {
    return null
  }
  return {
    spec: run.spec,
    outcome: run.status.outcome,
    spotify: run.status.spotify,
    curation: run.status.curation,
  }
}

type SpotifyRun = PlaylistRun & {
  status: Extract<PlaylistRunStatus, { phase: 'succeeded' }> & {
    spotify: SpotifySession
  }
}

function asSpotifyRun(run: PlaylistRun | null, id: number): SpotifyRun | null {
  if (run?.id !== id || run.status.phase !== 'succeeded' || !run.status.spotify) {
    return null
  }
  return run as SpotifyRun
}

function withSession(run: SpotifyRun, patch: Partial<SpotifySession>, seen = run.seen): PlaylistRun {
  return {
    ...run,
    seen,
    status: { ...run.status, spotify: { ...run.status.spotify, ...patch } },
  }
}

function restorePrevious(run: PlaylistRun): SpotifyRun | null {
  const previous = run.status.phase === 'active' ? run.status.previous : null
  if (!previous || !isLive(previous.outcome.preview.expiresAt)) {
    return null
  }
  return {
    id: run.id,
    spec: previous.spec,
    seen: false,
    status: {
      phase: 'succeeded',
      outcome: previous.outcome,
      transfer: null,
      spotify: previous.spotify,
      curation: previous.curation,
    },
  }
}

export const usePlaylistRunStore = create<PlaylistRunState>((set, get) => {
  function updateSession(
    id: number,
    allowed: (save: SpotifySaveState) => boolean,
    patch: (session: SpotifySession) => Partial<SpotifySession>,
    notify: boolean,
  ): boolean {
    const run = asSpotifyRun(get().run, id)
    if (!run || !allowed(run.status.spotify.save)) {
      return false
    }
    set({
      run: withSession(run, patch(run.status.spotify), notify ? false : run.seen),
    })
    return true
  }

  function settleController(): void {
    get().saveController?.abort()
    set({ saveController: null })
  }

  return {
    lastId: 0,
    run: null,
    controller: null,
    saveController: null,
    restoreController: null,
    returnTarget: null,
    resumeOffer: null,
    offerResume: (resumeOffer) => {
      if (!get().run) {
        set({ resumeOffer })
      }
    },
    withdrawResumeOffer: () => set({ resumeOffer: null }),
    keepForReturn: (returnTarget) => set({ returnTarget }),
    begin: (spec) => {
      const { run, lastId } = get()
      if (isRunBusy(run)) {
        return null
      }
      get().restoreController?.abort()
      const controller = new AbortController()
      const id = lastId + 1
      set({
        lastId: id,
        controller,
        restoreController: null,
        resumeOffer: null,
        run: {
          id,
          spec,
          status: {
            phase: 'active',
            startedAt: Date.now(),
            progress: null,
            previous: capturePrevious(run, spec),
          },
          seen: false,
        },
      })
      return { id, signal: controller.signal }
    },
    reportProgress: (id, progress) => {
      const { run } = get()
      if (!isActiveRun(run, id) || run.status.phase !== 'active') {
        return
      }
      set({
        run: {
          ...run,
          status: { ...run.status, progress },
        },
      })
    },
    succeed: (id, outcome) => {
      const { run } = get()
      if (!isActiveRun(run, id)) {
        return false
      }
      const playlistName =
        outcome.mode === 'spotify' ? (outcome.preview.playlist?.name ?? '') : ''
      set({
        controller: null,
        run: {
          ...run,
          seen: false,
          status: {
            phase: 'succeeded',
            outcome,
            transfer: null,
            spotify:
              outcome.mode === 'spotify' ? newSpotifySession(playlistName) : null,
            curation: UNCURATED,
          },
        },
      })
      return true
    },
    fail: (id, error) => {
      const { run } = get()
      if (!isActiveRun(run, id) || run.status.phase !== 'active') {
        return false
      }
      const restored = restorePrevious(run)
      if (restored) {
        set({
          controller: null,
          run: withSession(restored, { generationError: error }),
        })
        return true
      }
      set({
        controller: null,
        run: { ...run, seen: false, status: { phase: 'failed', error } },
      })
      return true
    },
    cancel: (id) => {
      const { run, controller } = get()
      if (!isActiveRun(run, id)) {
        return 'ignored'
      }
      const restored = restorePrevious(run)
      set({ controller: null, run: restored && { ...restored, seen: true } })
      controller?.abort()
      return restored ? 'restored' : 'cleared'
    },
    attachTransfer: (id, transfer, preparedFor) => {
      const { run } = get()
      if (
        run?.id !== id ||
        run.status.phase !== 'succeeded' ||
        run.status.curation !== preparedFor
      ) {
        return
      }
      set({ run: { ...run, status: { ...run.status, transfer } } })
    },
    setCuration: (id, curation) => {
      const { run } = get()
      if (
        run?.id !== id ||
        run.status.phase !== 'succeeded' ||
        run.status.curation === curation ||
        !isCurationEditable(run)
      ) {
        return
      }
      set({
        run: { ...run, status: { ...run.status, curation, transfer: null } },
      })
    },
    restore: (spec, outcome, transfer, curation) => {
      const { run, lastId } = get()
      if (run) {
        return false
      }
      const id = lastId + 1
      set({
        lastId: id,
        resumeOffer: null,
        run: {
          id,
          spec,
          status: {
            phase: 'succeeded',
            outcome,
            transfer,
            spotify: null,
            curation,
          },
          seen: true,
        },
      })
      return true
    },
    beginRestore: () => {
      get().restoreController?.abort()
      const controller = new AbortController()
      set({ restoreController: controller })
      return controller.signal
    },
    abortRestore: () => {
      get().restoreController?.abort()
      set({ restoreController: null, resumeOffer: null })
    },
    restoreSpotify: (spec, outcome, session, curation, options = { seen: true }) => {
      const { run, lastId } = get()
      if (run) {
        return false
      }
      const id = lastId + 1
      set({
        lastId: id,
        resumeOffer: null,
        run: {
          id,
          spec,
          status: {
            phase: 'succeeded',
            outcome,
            transfer: null,
            spotify: session,
            curation,
          },
          seen: options.seen,
        },
      })
      return true
    },
    setTitle: (id, title) => {
      updateSession(id, isUnsavedSave, () => ({ title }), false)
    },
    setCoverOption: (id, coverOption) => {
      updateSession(id, isUnsavedSave, () => ({ coverOption }), false)
    },
    markCoverRenderFailed: (id) => {
      updateSession(id, isSaveInFlight, () => ({ coverRenderFailed: true }), false)
    },
    beginSave: (id, confirmation) => {
      const run = asSpotifyRun(get().run, id)
      if (
        !run ||
        run.status.outcome.mode !== 'spotify' ||
        !isUnsavedSave(run.status.spotify.save) ||
        !run.status.outcome.preview.playlist ||
        !isValidTitle(run.status.spotify.title)
      ) {
        return null
      }
      const { spotify, outcome, curation } = run.status
      const { tracks } = run.status.outcome.preview.playlist
      const trackSelection = trackSelectionOf(tracks, curation)
      const { interruption, previewId } = outcome.preview
      if (
        interruption && (
          confirmation?.previewId !== previewId ||
          confirmation.trackCount !== trackSelection.length ||
          (interruptionRetryAt(interruption) ?? 0) > Date.now()
        )
      ) {
        return null
      }
      const controller = new AbortController()
      set({
        saveController: controller,
        run: withSession(run, {
          save: { phase: 'saving' },
          hadSaveAttempt: true,
          coverRenderFailed: false,
          generationError: null,
        }),
      })
      return {
        previewId: outcome.preview.previewId,
        title: spotify.title,
        coverOption: spotify.coverOption,
        trackSelection,
        ...(interruption ? { confirmInterruptedTrackCount: trackSelection.length } : {}),
        signal: controller.signal,
      }
    },
    beginReconcile: (id) => {
      const run = asSpotifyRun(get().run, id)
      if (!run) {
        return null
      }
      if (!isSaveInFlight(run.status.spotify.save)) {
        return null
      }
      get().saveController?.abort()
      const controller = new AbortController()
      set({
        saveController: controller,
        run: withSession(run, {
          save: { phase: 'reconciling', exhausted: false },
          hadSaveAttempt: true,
        }),
      })
      return controller.signal
    },
    pauseReconcile: (id) => {
      updateSession(
        id,
        (save) => save.phase === 'reconciling',
        () => ({ save: { phase: 'reconciling', exhausted: true } }),
        false,
      )
    },
    settleSave: (id, destination, publishedName) => {
      const changed = updateSession(
        id,
        isSaveInFlight,
        (session) => ({
          title: publishedName ?? session.title,
          save: { phase: 'settled', destination },
        }),
        true,
      )
      if (changed) {
        settleController()
      }
      return changed
    },
    failSave: (id, error, retryAt) => {
      const changed = updateSession(
        id,
        isSaveInFlight,
        () => ({ save: { phase: 'failed', error, retryAt } }),
        true,
      )
      if (changed) {
        settleController()
      }
      return changed
    },
    expireUnsaved: (id) => {
      updateSession(
        id,
        isUnsavedSave,
        () => ({ save: { phase: 'expired', mayHaveSaved: false } }),
        true,
      )
    },
    markUnavailable: (id, mayHaveSaved) => {
      const changed = updateSession(
        id,
        (save) => save.phase !== 'settled',
        () => ({ save: { phase: 'expired', mayHaveSaved } }),
        true,
      )
      if (changed) {
        settleController()
      }
    },
    markSeen: (id) => {
      const { run } = get()
      if (run?.id === id && !run.seen) {
        set({ run: { ...run, seen: true } })
      }
    },
    discard: () => {
      get().controller?.abort()
      get().saveController?.abort()
      get().restoreController?.abort()
      set({ run: null, controller: null, saveController: null, restoreController: null, resumeOffer: null })
    },
  }
})
