import { reloadPage } from '@/lib/runtime-recovery/reload-page'

const RESUMED_TRACK_KEY = 'melofuse.resumedTrack'

export function reloadPageKeepingTrack(trackId: string): void {
  try {
    sessionStorage.setItem(RESUMED_TRACK_KEY, trackId)
  } catch {
    // Without storage the reload still works and the list starts from its first song.
  }
  reloadPage()
}

export function readResumedTrackId(): string | null {
  try {
    return sessionStorage.getItem(RESUMED_TRACK_KEY)
  } catch {
    return null
  }
}

export function forgetResumedTrack(): void {
  try {
    sessionStorage.removeItem(RESUMED_TRACK_KEY)
  } catch {
    // Nothing was stored.
  }
}
