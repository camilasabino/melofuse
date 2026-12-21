import { readStoredGuestResult } from '@/lib/guest-result-storage'
import { registerRouteLoader } from '@/lib/runtime-recovery/route-preflight'
import { readStoredSpotifyPreview } from '@/lib/spotify-preview-storage'
import type { PlaylistRunFeature } from '@/stores/playlist-run-store'

let loaded: typeof import('./ready-result') | undefined

export function loadedGenerationResult() {
  return loaded
}

export async function loadGenerationResult() {
  loaded = await import('./ready-result')
  return loaded
}

registerRouteLoader(loadGenerationResult)

export function preloadGenerationResult() {
  // Rendering retries the import so only an actual result can trigger recovery.
  void loadGenerationResult().catch(() => {})
}

export function preloadStoredResult(feature: PlaylistRunFeature) {
  if (
    readStoredSpotifyPreview()?.feature === feature ||
    readStoredGuestResult()?.feature === feature
  ) {
    preloadGenerationResult()
  }
}
