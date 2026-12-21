import type { SpotifyPreviewInterruption } from '@melofuse/contracts';
import { SpotifyQuotaStopError } from '@/domain/errors/spotify-quota-stop.error';
import { PreviewError } from '@/domain/errors/preview.error';
import {
  isPreviewLive,
  isReadableBy,
  type SpotifyPreview,
  type SpotifyPreviewDestinationRecord,
} from '@/domain/preview/spotify-preview';

export function readableDestination(
  record: SpotifyPreviewDestinationRecord | null,
  userId: string,
): SpotifyPreviewDestinationRecord | null {
  if (record && !isReadableBy(record, userId)) {
    throw PreviewError.notFound();
  }
  return record;
}

export function readableLivePreview(
  preview: SpotifyPreview | null,
  userId: string,
  now: Date,
): SpotifyPreview | null {
  if (!preview || !isPreviewLive(preview, now)) {
    return null;
  }
  if (!isReadableBy(preview, userId)) {
    throw PreviewError.notFound();
  }
  return preview;
}

export function assertInterruptedPreviewCooldown(
  interruption: SpotifyPreviewInterruption,
): void {
  if (interruption.retryAfterSeconds === null) {
    return;
  }
  const retryAt =
    Date.parse(interruption.observedAt) +
    interruption.retryAfterSeconds * 1_000;
  const remaining = Math.ceil((retryAt - Date.now()) / 1_000);
  if (remaining > 0) {
    throw new SpotifyQuotaStopError(
      'Spotify requests are paused. Try again later.',
      interruption.code,
      {
        retryAfterSeconds: remaining,
        retryAfterSource: interruption.retryAfterSource,
        reason:
          interruption.code === 'SPOTIFY_QUOTA_EXCEEDED'
            ? 'QUOTA_EXCEEDED'
            : 'rate_limit',
      },
      'cooldown',
    );
  }
}
