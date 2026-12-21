import type { SpotifyPreviewInterruption } from '@melofuse/contracts'

export type InterruptedPreviewConfirmation = Readonly<{
  previewId: string
  trackCount: number
}>

export function interruptionRetryAt(
  interruption: SpotifyPreviewInterruption | undefined,
): number | null {
  if (!interruption || interruption.retryAfterSeconds === null) {
    return null
  }
  return Date.parse(interruption.observedAt) + interruption.retryAfterSeconds * 1_000
}
