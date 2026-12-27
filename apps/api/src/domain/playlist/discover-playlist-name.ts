import { buildMixPlaylistName } from '@melofuse/contracts';
import {
  DEFAULT_DISCOVER_ARTISTS,
  MAX_DISCOVER_ARTIST_SEEDS,
  MAX_TRACKS,
} from '@/domain/constants';

/** Similar artists fetched from Last.fm (over-fetch for resolve misses). */
export const DISCOVER_SIMILAR_FETCH = 40;
const DISCOVER_EXTENDED_SIMILAR_FETCH_MAX = 100;
// Never pool more candidates than the most seeds already bring.
const DISCOVER_EXTENDED_SIMILAR_POOL =
  DISCOVER_SIMILAR_FETCH * MAX_DISCOVER_ARTIST_SEEDS;
export const DISCOVER_MIN_SIMILAR = 2;
export const DISCOVER_MIN_SIMILAR_TRACKS = 4;
export const DISCOVER_SIMILAR_TRACK_FETCH = 100;
export const DISCOVER_FALLBACK_TOP_TRACKS_MIN = 20;
export const DISCOVER_FALLBACK_TOP_TRACKS_MAX = 50;
export const DISCOVER_FALLBACK_SIMILAR_ARTISTS_LIMIT = 12;
export const DISCOVER_FALLBACK_TOP_TRACKS_PER_ARTIST = 8;

/**
 * How many similar artists to include (seed is excluded from the mix).
 * Prefer more artists × fewer tracks so the playlist stays diverse.
 */
export function discoverSimilarTargetForTracks(trackTarget: number): number {
  return Math.min(
    DEFAULT_DISCOVER_ARTISTS,
    Math.max(DISCOVER_MIN_SIMILAR, trackTarget),
  );
}

export function discoverSimilarFetchPerSeed(
  artistTarget: number,
  seedCount: number,
): number {
  if (artistTarget <= DEFAULT_DISCOVER_ARTISTS) {
    return DISCOVER_SIMILAR_FETCH;
  }
  return Math.min(
    DISCOVER_EXTENDED_SIMILAR_FETCH_MAX,
    Math.floor(DISCOVER_EXTENDED_SIMILAR_POOL / seedCount),
  );
}

export function minimumResolvedDiscoverTracks(
  targetTrackCount: number,
): number {
  return Math.min(DISCOVER_MIN_SIMILAR_TRACKS, targetTrackCount);
}

/**
 * Per-artist fetch size. May slightly overshoot the total target;
 * callers trim with maxTracks so the playlist hits the chosen size.
 */
export function tracksPerSeedForDiscoverTarget(
  trackTarget: number,
  artistCount: number,
): number {
  if (artistCount <= 0) {
    return 1;
  }
  const raw = Math.ceil(trackTarget / artistCount);
  return Math.min(MAX_TRACKS, Math.max(1, raw));
}

export function buildDiscoverPlaylistName(...seedNames: string[]): string {
  return buildMixPlaylistName({
    seedNames,
    format: (seeds) => `Melofuse · Discover · ${seeds}`,
    emptyName: 'Melofuse · Discover · Discover',
  });
}

export function discoverSeedPhrase(seedNames: readonly string[]): string {
  const names = seedNames.map((name) => name.trim()).filter(Boolean);
  if (names.length < 2) {
    return names[0] ?? '';
  }
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function buildDiscoverPlaylistDescription(input: {
  seedName: string;
  seedType?: 'artist' | 'track';
  artistName?: string;
}): string {
  const seed = input.seedName.trim() || 'this pick';
  if (input.seedType === 'track') {
    const artist = input.artistName?.trim();
    const core = artist
      ? `Around “${seed}” by ${artist}. Made with Melofuse.`
      : `Around “${seed}”. Made with Melofuse.`;
    return truncate(core, 300);
  }
  return truncate(`In the orbit of ${seed}. Made with Melofuse.`, 300);
}

export function buildDiscoverTracksDescription(
  trackNames: readonly string[],
): string {
  const quoted = trackNames.map((name) => `“${name.trim()}”`);
  return truncate(
    `Around ${discoverSeedPhrase(quoted)}. Made with Melofuse.`,
    300,
  );
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}
