import {
  MIN_DISCOVER_ARTISTS,
  discoverMaxArtistsBounds,
} from '@melofuse/contracts';
import { MAX_DISCOVER_ARTISTS, MAX_TRACKS } from '@/domain/constants';
import type { Track } from '@/domain/track/track.entity';
import type { AiIntent } from './ai-intent';
import { candidateTrackCountForDuration } from './ai-target-duration';

export function statedArtistLimit(intent: AiIntent): number | null {
  return intent.maxArtists ?? null;
}

/** The AI wire format never carries a null limit, so an unstated one has no key. */
export function withArtistLimit(
  intent: AiIntent,
  limit: number | null,
): AiIntent {
  const unlimited = { ...intent };
  delete unlimited.maxArtists;

  return limit === null ? unlimited : { ...unlimited, maxArtists: limit };
}

export function supportsArtistLimit(intent: AiIntent): boolean {
  return intent.kind === 'discover_artist';
}

export function boundedArtistLimit(intent: AiIntent): number | null {
  const stated = statedArtistLimit(intent);

  return stated === null || !supportsArtistLimit(intent)
    ? null
    : Math.min(stated, MAX_DISCOVER_ARTISTS);
}

export function appliedArtistLimit(intent: AiIntent): number | null {
  const limit = boundedArtistLimit(intent);
  const bounds = discoverMaxArtistsBounds(
    intent.targetTrackCount ?? MAX_TRACKS,
  );

  return limit === null || !bounds ? null : Math.min(limit, bounds.max);
}

export function shownArtistLimit(intent: AiIntent): number | null {
  return appliedArtistLimit(intent) ?? statedArtistLimit(intent);
}

export function distinctArtistCount(tracks: readonly Track[]): number {
  return new Set(tracks.map(primaryArtistId)).size;
}

export function withinArtistLimit(
  candidates: readonly Track[],
  fixedTracks: readonly Track[],
  limit: number | null,
): Track[] {
  if (limit === null) {
    return [...candidates];
  }
  const artists = new Set(fixedTracks.map(primaryArtistId));

  return candidates.filter((track) => {
    const artist = primaryArtistId(track);
    if (!artists.has(artist) && artists.size >= limit) {
      return false;
    }
    artists.add(artist);
    return true;
  });
}

/**
 * A regeneration asks only for the unused slots, to be taken by artists the kept
 * songs do not have (see heldArtists). A retain-and-fill keeps the ranking,
 * where asking for the full limit lets the fill reuse the kept artists.
 */
export function fillArtistLimit(
  intent: AiIntent,
  keptTracks: readonly Track[],
  regenerates: boolean,
): number | null {
  const limit = appliedArtistLimit(intent);
  if (limit === null || !regenerates) {
    return limit;
  }
  return Math.max(
    MIN_DISCOVER_ARTISTS,
    limit - distinctArtistCount(keptTracks),
  );
}

export interface HeldArtists {
  artists: { id: string; name: string }[];
  fillsLimit: boolean;
}

/**
 * The artists of the kept songs already count toward the limit. With slots left,
 * a regeneration has to reach past them in the new ranking; with none, only they
 * can add songs.
 */
export function heldArtists(
  intent: AiIntent,
  keptTracks: readonly Track[],
  regenerates: boolean,
): HeldArtists | undefined {
  const limit = appliedArtistLimit(intent);
  const names = new Map(
    keptTracks.map((track) => [primaryArtistId(track), track.artistName]),
  );
  if (limit === null || names.size === 0) {
    return undefined;
  }
  const fillsLimit = names.size >= limit;

  return fillsLimit || regenerates
    ? { artists: [...names].map(([id, name]) => ({ id, name })), fillsLimit }
    : undefined;
}

/**
 * With one open slot, one requested artist may be the only one admitted, so it
 * has to bring enough songs to cover everything the kept ones do not.
 */
export function regenerationTrackCount(
  intent: AiIntent,
  keptTracks: readonly Track[],
): number | null {
  const limit = appliedArtistLimit(intent);
  const requested = fillArtistLimit(intent, keptTracks, true);
  const target =
    intent.targetTrackCount ??
    (intent.targetDurationMinutes === null
      ? null
      : candidateTrackCountForDuration(intent.targetDurationMinutes));

  if (
    limit === null ||
    requested === null ||
    target === null ||
    heldArtists(intent, keptTracks, true)?.fillsLimit
  ) {
    return null;
  }
  const openSlots = limit - distinctArtistCount(keptTracks);
  const needed = Math.ceil(
    ((target - keptTracks.length) * requested) / openSlots,
  );

  return needed > target ? Math.min(MAX_TRACKS, needed) : null;
}

function primaryArtistId(track: Track): string {
  return track.artistId.getValue();
}
