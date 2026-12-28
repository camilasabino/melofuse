import { Injectable } from '@nestjs/common';
import {
  GenerateDiscoverRequestSchema,
  GenerateMixRequestSchema,
  SpotifyPreviewInterruptionSchema,
  type SpotifyPreviewInterruption,
} from '@melofuse/contracts';
import type { z } from 'zod';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import type { SpotifyQuotaStopError } from '@/domain/errors/spotify-quota-stop.error';
import { isDurationWithinTolerance } from '@/domain/ai/ai-target-duration';
import { totalDurationMs } from '@/domain/ai/ai-track-selection';
import { throwIfGenerationStopped } from '@/application/services/generation-cancellation';
import { GeneratedPlaylist } from '@/domain/playlist/generated-playlist';
import type { TrackAcceptance } from '@/domain/services/accepted-track-pool';
import {
  measureGeneration,
  recordDeliveredTracks,
} from '@/application/services/generation-metrics';
import type { ProgressReporter } from '@/application/services/generation-progress.tracker';
import {
  acceptTrackExcluding,
  playlistWithExecutedConstraints,
  readRecipeConstraints,
} from '@/application/services/executed-recipe-constraints';
import { GenerateArtistMixUseCase } from './generate-artist-mix.use-case';
import { GenerateGenreMixUseCase } from './generate-genre-mix.use-case';
import type { HeldArtists } from '@/domain/ai/ai-artist-limit';
import { GenerateDiscoverPlaylistUseCase } from './generate-discover-playlist.use-case';

export interface PlaylistGenerationOptions {
  onProgress?: ProgressReporter;
  acceptTrack?: TrackAcceptance;
  heldArtists?: HeldArtists;
  onInterruption?: (interruption: SpotifyPreviewInterruption) => void;
}

export type PlaylistGenerationRequest =
  | z.output<typeof GenerateMixRequestSchema>
  | z.output<typeof GenerateDiscoverRequestSchema>;

@Injectable()
export class GeneratePlaylistUseCase {
  constructor(
    private readonly artistMix: GenerateArtistMixUseCase,
    private readonly genreMix: GenerateGenreMixUseCase,
    private readonly discover: GenerateDiscoverPlaylistUseCase,
  ) {}

  execute(
    request: PlaylistGenerationRequest,
    options?: PlaylistGenerationOptions,
  ): Promise<GeneratedPlaylist> {
    return measureGeneration(request.kind, () =>
      this.generate(request, options),
    );
  }

  private async generate(
    request: PlaylistGenerationRequest,
    options?: PlaylistGenerationOptions,
  ): Promise<GeneratedPlaylist> {
    const constraints = readRecipeConstraints(request);
    const acceptTrack = acceptTrackExcluding(
      constraints.exclusions,
      options?.acceptTrack,
    );
    const forwarded =
      acceptTrack && acceptTrack !== options?.acceptTrack
        ? { ...options, acceptTrack }
        : options;
    const stop: { error?: SpotifyQuotaStopError; observedAt?: string } = {};
    const generated =
      request.kind === 'artist_mix' && options?.onInterruption
        ? await this.artistMix.execute(request, {
            ...generationOptions(forwarded),
            onSpotifyStop: (error) => {
              stop.error = error;
              stop.observedAt = new Date().toISOString();
            },
          })
        : await this.dispatch(request, forwarded);

    let playlist: GeneratedPlaylist;
    try {
      playlist = constraints.active
        ? playlistWithExecutedConstraints(
            generated,
            constraints,
            request.popularity,
          )
        : generated;
    } catch (error) {
      if (
        stop.error &&
        error instanceof BusinessRuleError &&
        error.code === 'NO_TRACKS_FOUND'
      ) {
        throw stop.error;
      }
      throw error;
    }

    if (stop.error && stop.observedAt) {
      throwIfGenerationStopped();
      options?.onInterruption?.(
        finalizedInterruption(playlist, stop.error, stop.observedAt),
      );
    }

    recordDeliveredTracks(playlist.tracks);
    return playlist;
  }

  private dispatch(
    request: PlaylistGenerationRequest,
    options?: PlaylistGenerationOptions,
  ): Promise<GeneratedPlaylist> {
    switch (request.kind) {
      case 'artist_mix':
        return this.artistMix.execute(request, generationOptions(options));
      case 'genre_mix':
        return this.genreMix.execute(request, generationOptions(options));
      default:
        return this.discover.execute(request, generationOptions(options));
    }
  }
}

function generationOptions(
  options?: PlaylistGenerationOptions,
): PlaylistGenerationOptions | undefined {
  const selected = {
    ...(options?.onProgress ? { onProgress: options.onProgress } : {}),
    ...(options?.acceptTrack ? { acceptTrack: options.acceptTrack } : {}),
    ...(options?.heldArtists ? { heldArtists: options.heldArtists } : {}),
  };
  return Object.keys(selected).length > 0 ? selected : undefined;
}

function finalizedInterruption(
  playlist: GeneratedPlaylist,
  error: SpotifyQuotaStopError,
  observedAt: string,
): SpotifyPreviewInterruption {
  const { generation, tracks } = playlist;
  if (generation.kind !== 'artist_mix') {
    throw error;
  }
  const covered = new Set(tracks.map((track) => track.artistId.getValue()));
  const distinct = new Set(tracks.map((track) => track.id.getValue()));
  const targetDuration = generation.targetDurationMinutes;
  if (
    !generation.seeds.every((seed) => covered.has(seed.id)) ||
    distinct.size !== tracks.length ||
    (targetDuration !== null &&
      !isDurationWithinTolerance(totalDurationMs(tracks), targetDuration))
  ) {
    throw error;
  }

  const interruption = SpotifyPreviewInterruptionSchema.safeParse({
    provider: 'spotify',
    code: error.quotaCode,
    cause: error.causeType,
    requestedTrackCount: generation.seeds.length * generation.tracksPerSeed,
    deliveredTrackCount: tracks.length,
    retryAfterSeconds: error.throttle.retryAfterSeconds,
    retryAfterSource: error.throttle.retryAfterSource,
    observedAt,
  });
  if (!interruption.success) {
    throw error;
  }
  return interruption.data;
}
