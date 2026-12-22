import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  removedPositions,
  type TrackCuration,
} from '@/components/playlist/track-curation'
import { refreshSession } from '@/hooks/use-auth'
import { useCapabilities } from '@/hooks/use-capabilities'
import { onPageResume } from '@/lib/page-resume'
import { onSessionEndedElsewhere } from '@/lib/session-end-broadcast'
import type { SpotifyGenerationOutcome } from '@/lib/playlist-generation'
import { offerLatestPreview } from '@/lib/spotify-preview-offer'
import { restoreSpotifyPreview } from '@/lib/spotify-preview-save'
import {
  clearDismissedOffer,
  clearStoredSpotifyPreview,
  readStoredSpotifyPreview,
  writeStoredSpotifyPreview,
  type StoredSpotifyPreview,
} from '@/lib/spotify-preview-storage'
import { useAuthStore } from '@/stores/auth-store'
import {
  isUnsavedSave,
  usePlaylistRunStore,
  type PlaylistRun,
  type PlaylistRunSpec,
  type SpotifySession,
} from '@/stores/playlist-run-store'

function referenceOf(
  ownerId: string,
  spec: PlaylistRunSpec,
  outcome: SpotifyGenerationOutcome,
  session: SpotifySession,
  curation: TrackCuration,
): StoredSpotifyPreview | null {
  if (spec.mode !== 'spotify' || session.save.phase === 'expired') {
    return null
  }
  const shared = {
    ownerId,
    previewId: outcome.preview.previewId,
    expiresAt: outcome.preview.expiresAt,
    title: session.title,
    coverOption: session.coverOption,
    saveAttempted: session.hadSaveAttempt,
    removedPositions: removedPositions(curation),
  }
  return spec.feature === 'mix'
    ? { ...shared, feature: 'mix', request: spec.request }
    : { ...shared, feature: 'discover', request: spec.request }
}

function storedReferenceOf(
  ownerId: string,
  run: PlaylistRun | null,
): StoredSpotifyPreview | null {
  if (!run) {
    return null
  }
  const { status } = run
  if (status.phase === 'active' && status.previous) {
    const { spec, outcome, spotify, curation } = status.previous
    return referenceOf(ownerId, spec, outcome, spotify, curation)
  }
  if (
    status.phase === 'succeeded' &&
    status.outcome.mode === 'spotify' &&
    status.spotify
  ) {
    return referenceOf(
      ownerId,
      run.spec,
      status.outcome,
      status.spotify,
      status.curation,
    )
  }
  return null
}

function persist(run: PlaylistRun | null): void {
  const ownerId = useAuthStore.getState().user?.id
  if (!ownerId) {
    if (run?.spec.mode === 'guest') {
      clearStoredSpotifyPreview()
    }
    return
  }
  const stored = storedReferenceOf(ownerId, run)
  if (stored) {
    writeStoredSpotifyPreview(stored)
    return
  }
  clearStoredSpotifyPreview()
}

function dropSpotifyRun(): void {
  const runs = usePlaylistRunStore.getState()
  runs.abortRestore()
  if (runs.run?.spec.mode === 'spotify') {
    runs.discard()
  }
}

function forgetSpotifyPreview(): void {
  clearStoredSpotifyPreview()
  clearDismissedOffer()
  dropSpotifyRun()
}

const EXPIRY_KEY_SEPARATOR = '|'
const EXPIRY_RECHECK_MS = 60_000

function unsavedExpiryKey(run: PlaylistRun | null): string | null {
  if (
    run?.status.phase !== 'succeeded' ||
    run.status.outcome.mode !== 'spotify' ||
    !run.status.spotify ||
    !isUnsavedSave(run.status.spotify.save)
  ) {
    return null
  }
  return [run.id, run.status.outcome.preview.expiresAt].join(EXPIRY_KEY_SEPARATOR)
}

export function useSpotifyPreviewLifecycle(): void {
  const queryClient = useQueryClient()
  const { isResolved, canGenerate } = useCapabilities()
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const restoreStarted = useRef(false)
  const lastUserId = useRef<string | null>(null)

  useEffect(
    () =>
      onSessionEndedElsewhere(() => {
        forgetSpotifyPreview()
        void refreshSession({ retries: false })
      }),
    [],
  )

  useEffect(
    () =>
      usePlaylistRunStore.subscribe((state, previous) => {
        if (
          state.run?.id === previous.run?.id &&
          state.run?.status === previous.run?.status
        ) {
          return
        }
        persist(state.run)
      }),
    [],
  )

  useEffect(() => {
    if (!isResolved) {
      return
    }
    if (userId === null) {
      restoreStarted.current = false
      dropSpotifyRun()
      return
    }
    const accountChanged =
      lastUserId.current !== null && lastUserId.current !== userId
    lastUserId.current = userId
    if (accountChanged || !canGenerate) {
      restoreStarted.current = false
      forgetSpotifyPreview()
      return
    }
    if (restoreStarted.current || usePlaylistRunStore.getState().run) {
      return
    }
    restoreStarted.current = true
    const stored = readStoredSpotifyPreview()
    if (!stored || stored.ownerId !== userId) {
      if (stored) {
        clearStoredSpotifyPreview()
      }
      void offerLatestPreview()
      return
    }
    void restoreSpotifyPreview(stored, queryClient)
  }, [isResolved, userId, canGenerate, queryClient])

  const expiryKey = usePlaylistRunStore((state) => unsavedExpiryKey(state.run))

  useEffect(() => {
    if (expiryKey === null) {
      return
    }
    const [id, expiresAt] = expiryKey.split(EXPIRY_KEY_SEPARATOR)
    const deadline = Date.parse(expiresAt)
    let timer: number | undefined
    function check(): void {
      window.clearTimeout(timer)
      const remaining = deadline - Date.now()
      if (remaining > 0) {
        timer = window.setTimeout(check, Math.min(remaining, EXPIRY_RECHECK_MS))
        return
      }
      usePlaylistRunStore.getState().expireUnsaved(Number(id))
    }

    timer = window.setTimeout(check, 0)
    const unsubscribe = onPageResume(check)
    return () => {
      window.clearTimeout(timer)
      unsubscribe()
    }
  }, [expiryKey])
}
