import {
  MIN_DISCOVER_ARTISTS,
  type AiRecognizedCriteria,
} from '@melofuse/contracts';
import { MAX_TRACKS } from '@/domain/constants';
import { statedArtistLimit } from './ai-artist-limit';
import type { AiIntent } from './ai-intent';
import { MIN_TARGET_DURATION_MINUTES } from './ai-intent-rules';
import { aiSelectionFilters } from './ai-selection-filters';
import { lacksStartingPoint } from './ai-seeds';

export function recognizedCriteria(
  intent: AiIntent,
): AiRecognizedCriteria | null {
  if (!lacksStartingPoint(intent)) {
    return null;
  }

  const { releaseRange, region, femaleVocals, excludeLive } =
    aiSelectionFilters(intent);
  const {
    targetTrackCount,
    targetDurationMinutes,
    popularity,
    orderMode,
    excludeArtists,
    excludeTracks,
  } = intent;
  const maxArtists = statedArtistLimit(intent);

  const criteria: AiRecognizedCriteria = {
    ...(releaseRange ? { releaseRange } : {}),
    ...(region ? { region } : {}),
    ...(femaleVocals ? { femaleVocals } : {}),
    ...(excludeLive ? { excludeLive } : {}),
    ...(targetTrackCount !== null &&
    targetTrackCount >= 1 &&
    targetTrackCount <= MAX_TRACKS
      ? { targetTrackCount }
      : {}),
    ...(targetDurationMinutes !== null &&
    targetDurationMinutes >= MIN_TARGET_DURATION_MINUTES
      ? { targetDurationMinutes }
      : {}),
    ...(maxArtists !== null && maxArtists >= MIN_DISCOVER_ARTISTS
      ? { maxArtists }
      : {}),
    ...(popularity ? { popularity } : {}),
    ...(orderMode ? { orderMode } : {}),
    ...(excludeArtists.length > 0 ? { excludeArtists } : {}),
    ...(excludeTracks.length > 0 ? { excludeTracks } : {}),
  };

  return Object.keys(criteria).length > 0 ? criteria : null;
}
