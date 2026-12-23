import { discoverMaxArtistsBounds } from '@melofuse/contracts';
import { appliedArtistLimit } from '@/domain/ai/ai-artist-limit';
import {
  AI_DEFAULT_ORDER_MODE,
  AI_DEFAULT_POPULARITY,
  type AiIntent,
} from '@/domain/ai/ai-intent';
import type {
  ResolvedAiSeeds,
  ResolvedAiTrackSeed,
} from '@/domain/ai/ai-resolved-seeds';
import { aiSelectionFilters } from '@/domain/ai/ai-selection-filters';
import { candidateTrackCountForDuration } from '@/domain/ai/ai-target-duration';
import type { AiExclusions } from '@/domain/ai/ai-track-selection';
import { maxTracksPerSeedForCount } from '@/domain/constants';
import { moodGenreIds } from '@/domain/genre/mood-genres';
import type { PlaylistGenerationRequest } from '@/application/use-cases/generate-playlist.use-case';

const DEFAULT_ARTIST_MIX_TRACKS_PER_SEED = 10;
const DEFAULT_GENRE_MIX_TRACKS_PER_SEED = 25;
const DEFAULT_DISCOVER_TRACK_TARGET = 30;
const AI_DISCOVER_TRACK_PRESETS = [15, 30, 50] as const;

export interface AiExecutionPlan {
  request: PlaylistGenerationRequest;
  targetTrackCount: number | null;
  targetDurationMinutes: number | null;
  exclusions: AiExclusions;
}

export function buildAiExecutionPlan(
  intent: AiIntent,
  seeds: ResolvedAiSeeds,
  candidateCount: number | null = candidateTrackCount(intent),
): AiExecutionPlan {
  return {
    request: generationRequest(intent, seeds, candidateCount),
    targetTrackCount: intent.targetTrackCount,
    targetDurationMinutes: intent.targetDurationMinutes,
    exclusions: {
      artists: intent.excludeArtists,
      tracks: intent.excludeTracks,
    },
  };
}

export function recordedDiscoverTarget(
  intent: AiIntent,
  seedCount: number,
): number {
  return discoverTarget(intent, candidateTrackCount(intent), seedCount);
}

export function candidateTrackCount(intent: AiIntent): number | null {
  if (intent.targetTrackCount !== null) {
    return intent.targetTrackCount;
  }
  if (intent.targetDurationMinutes !== null) {
    return candidateTrackCountForDuration(intent.targetDurationMinutes);
  }
  return null;
}

function generationRequest(
  intent: AiIntent,
  seeds: ResolvedAiSeeds,
  candidateCount: number | null,
): PlaylistGenerationRequest {
  const settings = {
    name: '',
    description: '',
    popularity: intent.popularity ?? AI_DEFAULT_POPULARITY,
    orderMode: intent.orderMode ?? AI_DEFAULT_ORDER_MODE,
  };

  switch (intent.kind) {
    case 'artist_mix':
      return {
        ...settings,
        kind: 'artist_mix',
        artistIds: seeds.artists.map((artist) => artist.id),
        artists: seeds.artists.map((artist) => ({
          id: artist.id,
          name: artist.name,
          imageUrl: artist.imageUrl ?? null,
        })),
        filters: aiSelectionFilters(intent),
        tracksPerSeed: tracksPerSeed(
          seeds.artists.length,
          candidateCount,
          DEFAULT_ARTIST_MIX_TRACKS_PER_SEED,
        ),
      };
    case 'genre_mix': {
      const genreIds = genreSeedIds(intent, seeds);
      return {
        ...settings,
        kind: 'genre_mix',
        genreIds,
        filters: aiSelectionFilters(intent),
        tracksPerSeed: tracksPerSeed(
          genreIds.length,
          candidateCount,
          DEFAULT_GENRE_MIX_TRACKS_PER_SEED,
        ),
      };
    }
    case 'discover_artist': {
      const [artist, ...others] = seeds.artists;
      const targetTrackCount = discoverTarget(
        intent,
        candidateCount,
        seeds.artists.length,
      );
      return {
        ...settings,
        kind: 'discover_artist',
        artistId: artist.id,
        artist: {
          id: artist.id,
          name: artist.name,
          imageUrl: artist.imageUrl ?? null,
        },
        ...(others.length > 0
          ? { additionalArtistIds: others.map((other) => other.id) }
          : {}),
        targetTrackCount,
        ...artistLimitSetting(intent, targetTrackCount),
        filters: aiSelectionFilters(intent),
      };
    }
    case 'discover_track': {
      const [track, ...others] = requiredTrackSeeds(seeds);
      return {
        ...settings,
        kind: 'discover_track',
        trackId: track.id,
        track: trackSnapshot(track),
        ...(others.length > 0
          ? { additionalTracks: others.map(trackSnapshot) }
          : {}),
        targetTrackCount: discoverTarget(
          intent,
          candidateCount,
          seeds.tracks.length,
        ),
        filters: aiSelectionFilters(intent),
      };
    }
  }
}

function artistLimitSetting(
  intent: AiIntent,
  targetTrackCount: number,
): { maxArtists?: number } {
  const limit = appliedArtistLimit(intent);
  const bounds = discoverMaxArtistsBounds(targetTrackCount);

  return limit === null || !bounds
    ? {}
    : { maxArtists: Math.min(limit, bounds.max) };
}

function genreSeedIds(intent: AiIntent, seeds: ResolvedAiSeeds): string[] {
  if (seeds.genres.length > 0 || intent.mood === null) {
    return seeds.genres.map((genre) => genre.id);
  }
  return [...moodGenreIds(intent.mood)];
}

function tracksPerSeed(
  seedCount: number,
  candidateCount: number | null,
  defaultPerSeed: number,
): number {
  const maxPerSeed = maxTracksPerSeedForCount(seedCount);

  if (candidateCount === null) {
    return Math.min(defaultPerSeed, maxPerSeed);
  }
  return Math.min(maxPerSeed, Math.ceil(candidateCount / seedCount));
}

function discoverTarget(
  intent: AiIntent,
  candidateCount: number | null,
  seedCount: number,
): number {
  if (candidateCount === null) {
    return DEFAULT_DISCOVER_TRACK_TARGET;
  }
  const trimCouldDropSeeds =
    seedCount > 1 && candidateCount === intent.targetTrackCount;
  if (trimCouldDropSeeds) {
    return candidateCount;
  }
  return (
    AI_DISCOVER_TRACK_PRESETS.find((target) => target >= candidateCount) ??
    AI_DISCOVER_TRACK_PRESETS[AI_DISCOVER_TRACK_PRESETS.length - 1]
  );
}

function requiredTrackSeeds(seeds: ResolvedAiSeeds): ResolvedAiTrackSeed[] {
  if (seeds.tracks.length === 0) {
    throw new Error('A resolved seed track is required for track discovery.');
  }
  return seeds.tracks;
}

function trackSnapshot(track: ResolvedAiTrackSeed) {
  return {
    id: track.id,
    name: track.name,
    artistId: track.artistId,
    artistName: track.artistName,
    albumImageUrl: track.imageUrl ?? null,
    uri: track.uri,
    durationMs: track.durationMs,
    popularity: track.popularity,
  };
}
