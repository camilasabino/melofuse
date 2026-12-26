import type {
  AiClarification,
  AiClarificationOption as AiClarificationOptionDto,
  AiIntentSummary,
  AiRefinementCandidateDto,
  AiSessionCreatedDto,
  AiSessionDto,
} from '@melofuse/contracts';
import {
  clarificationOptionId,
  type AiClarificationOption,
  type AiIntent,
  type AiIntentClarification,
} from '@/domain/ai/ai-intent';
import {
  shownArtistLimit,
  statedArtistLimit,
} from '@/domain/ai/ai-artist-limit';
import { resolveAiGenreSeeds } from '@/domain/ai/ai-genre-seeds';
import { recognizedCriteria } from '@/domain/ai/ai-recognized-criteria';
import { aiSelectionFilters } from '@/domain/ai/ai-selection-filters';
import { moodNotAppliedReason } from '@/domain/ai/ai-mood-execution';
import type { AiGenerationResult, AiSession } from '@/domain/ai/ai-session';
import { aiSessionId } from '@/application/services/ai-session-credential';

export interface AiSessionResponseOptions {
  includeRecognizedCriteria?: boolean;
}

export function toAiSessionResponse(
  token: string,
  session: AiSession,
  options: AiSessionResponseOptions = {},
): AiSessionDto {
  const intent = session.aiSafe.intent;
  const isReady = intent !== null && session.clarification === null;

  return {
    sessionId: aiSessionId(token),
    expiresAt: session.expiresAt,
    status: isReady ? 'ready' : 'needs_clarification',
    intent: isReady ? toIntentSummary(intent) : null,
    clarification: session.clarification
      ? toClarification(
          session.clarification,
          options.includeRecognizedCriteria ? intent : null,
        )
      : null,
  };
}

export function toAiSessionCreatedResponse(
  token: string,
  session: AiSession,
  options: AiSessionResponseOptions = {},
): AiSessionCreatedDto {
  return {
    ...toAiSessionResponse(token, session, options),
    accessKey: token,
  };
}

export function toIntentSummary(intent: AiIntent): AiIntentSummary {
  const genreSeeds = resolveAiGenreSeeds(intent.genres);
  const [seedTrack = null, ...additionalSeedTracks] = intent.seedTracks;

  return {
    kind: intent.kind,
    artists: intent.artists,
    genres: genreSeeds.genres.map((genre) => genre.name),
    filters: aiSelectionFilters(intent),
    seedTrack,
    ...(additionalSeedTracks.length > 0 ? { additionalSeedTracks } : {}),
    targetTrackCount: intent.targetTrackCount,
    targetDurationMinutes: intent.targetDurationMinutes,
    ...artistLimitSummary(intent),
    mood: intent.mood,
    moodNotAppliedReason: moodNotAppliedReason(intent),
    popularity: intent.popularity,
    orderMode: intent.orderMode,
    excludeArtists: intent.excludeArtists,
    excludeTracks: intent.excludeTracks,
    unmetConstraints: intent.unsupportedConstraints,
  };
}

function artistLimitSummary(
  intent: AiIntent,
): Pick<AiIntentSummary, 'maxArtists' | 'requestedMaxArtists'> {
  const requested = statedArtistLimit(intent);
  const shown = shownArtistLimit(intent);

  if (requested === null || shown === null) {
    return {};
  }
  return {
    maxArtists: shown,
    ...(shown === requested ? {} : { requestedMaxArtists: requested }),
  };
}

export function toGeneratedPreview(
  result: AiGenerationResult,
): AiRefinementCandidateDto {
  const { name, description, seeds, tracks, coverArtwork } = result.playlist;

  return {
    playlist: {
      name,
      description,
      seeds,
      tracks,
      ...(coverArtwork ? { coverArtwork } : {}),
    },
    trackCount: tracks.length,
    durationMs: result.durationMs,
    unmetConstraints: result.unmetConstraints,
  };
}

function toClarification(
  clarification: AiIntentClarification,
  intent: AiIntent | null,
): AiClarification {
  const recognized = intent ? recognizedCriteria(intent) : null;

  return {
    reason: clarification.reason,
    seedType: clarification.seedType,
    limit: clarification.limit,
    names: clarification.names,
    unsupportedConstraints: clarification.unsupportedConstraints,
    options: clarification.options.map(toOption),
    ...(recognized ? { recognizedCriteria: recognized } : {}),
  };
}

function toOption(option: AiClarificationOption): AiClarificationOptionDto {
  const id = clarificationOptionId(option);

  switch (option.type) {
    case 'set_kind':
      return { id, type: option.type, kind: option.kind };
    case 'keep_seed':
      return {
        id,
        type: option.type,
        seedType: option.seedType,
        label: option.label,
      };
    case 'set_track_count':
      return { id, type: option.type, trackCount: option.trackCount };
    case 'set_max_artists':
      return { id, type: option.type, maxArtists: option.maxArtists };
    case 'set_order_mode':
      return { id, type: option.type, orderMode: option.orderMode };
  }
}
