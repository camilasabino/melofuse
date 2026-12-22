import { Inject, Injectable } from '@nestjs/common';
import type {
  SpotifyPreviewDto,
  SpotifyPreviewInterruption,
} from '@melofuse/contracts';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import { CoordinationUnavailableError } from '@/domain/errors/coordination-unavailable.error';
import {
  createSpotifyPreview,
  type SpotifyPreview,
} from '@/domain/preview/spotify-preview';
import {
  SPOTIFY_PREVIEW_MAX_BYTES,
  SPOTIFY_PREVIEW_TTL_MS,
} from '@/domain/preview/spotify-preview.policy';
import {
  SPOTIFY_PREVIEW_REPOSITORY,
  type SpotifyPreviewRepositoryPort,
} from '@/domain/repositories/spotify-preview.repository.port';
import { toTrackResponse } from '@/application/dto/playlist-response.dto';
import { CreationUsageRecorder } from '@/application/services/creation-usage-recorder.service';
import {
  throwIfGenerationStopped,
  withinGenerationDeadline,
} from '@/application/services/generation-cancellation';
import { toSpotifyPreviewResponse } from '@/application/dto/spotify-preview-response.dto';
import type { ProgressReporter } from '@/application/services/generation-progress.tracker';
import {
  measureGeneration,
  recordGenerationInterruption,
  recordInterruptedPreviewAction,
} from '@/application/services/generation-metrics';
import {
  assertInterruptedPreviewCooldown,
  readableLivePreview,
} from '@/application/services/spotify-preview-access';
import {
  logPreviewCreated,
  logPreviewDiagnostic,
} from '@/application/services/spotify-preview-observability';
import {
  GeneratePlaylistUseCase,
  type PlaylistGenerationRequest,
} from './generate-playlist.use-case';

type SpotifyPreviewInput = {
  userId: string;
  request: PlaylistGenerationRequest;
};
type SpotifyPreviewOptions = {
  onProgress?: ProgressReporter;
  supportsInterruption?: boolean;
  retryPreviewId?: string;
};

@Injectable()
export class CreateSpotifyPreviewUseCase {
  constructor(
    private readonly generator: GeneratePlaylistUseCase,
    @Inject(SPOTIFY_PREVIEW_REPOSITORY)
    private readonly previews: SpotifyPreviewRepositoryPort,
    private readonly usage: CreationUsageRecorder,
  ) {}

  execute(
    input: SpotifyPreviewInput,
    options?: SpotifyPreviewOptions,
  ): Promise<SpotifyPreviewDto> {
    if (input.request.kind !== 'artist_mix' || !options?.supportsInterruption) {
      return this.create(input, options?.onProgress);
    }
    return measureGeneration('artist_mix', async () => {
      if (options.retryPreviewId) {
        await this.recordManualRetry(input.userId, options.retryPreviewId);
      }
      return this.create(input, options.onProgress, true);
    });
  }

  private async create(
    input: SpotifyPreviewInput,
    onProgress?: ProgressReporter,
    supportsInterruption = false,
  ): Promise<SpotifyPreviewDto> {
    let interruption: SpotifyPreviewInterruption | undefined;
    const generated = await withinGenerationDeadline(() =>
      this.generator.execute(
        input.request,
        onProgress || supportsInterruption
          ? {
              onProgress,
              ...(supportsInterruption
                ? {
                    onInterruption: (value) => {
                      interruption = value;
                    },
                  }
                : {}),
            }
          : undefined,
      ),
    );
    if (generated.tracks.length === 0) {
      throw BusinessRuleError.noTracksFound();
    }

    const preview = createSpotifyPreview(
      {
        ownerUserId: input.userId,
        request: input.request,
        interruption,
        playlist: {
          name: generated.name,
          description: generated.description,
          generation: generated.generation,
          seeds: [...generated.seeds],
          tracks: generated.tracks.map(toTrackResponse),
          ...(generated.coverArtwork
            ? { coverArtwork: { ...generated.coverArtwork } }
            : {}),
        },
      },
      new Date(),
    );
    assertWithinSizeCap(preview);

    throwIfGenerationStopped();
    if (supportsInterruption) {
      await this.completeStaged(preview);
    } else {
      await this.previews.create(preview, SPOTIFY_PREVIEW_TTL_MS);
    }
    await this.rememberAsLatest(preview);

    if (preview.interruption) {
      recordGenerationInterruption(
        preview.interruption,
        preview.playlist.seeds.length,
      );
    } else {
      logPreviewCreated({
        kind: generated.generation.kind,
        trackCount: generated.tracks.length,
      });
    }
    await this.usage.record(input.userId, preview.playlist, () =>
      logPreviewDiagnostic('usage_not_recorded'),
    );
    return toSpotifyPreviewResponse(preview);
  }

  private async completeStaged(preview: SpotifyPreview): Promise<void> {
    await this.previews.stage(preview, SPOTIFY_PREVIEW_TTL_MS);
    const ttlMs = Date.parse(preview.expiresAt) - Date.now();
    // The staged record is unreadable. This check authorizes the atomic promotion.
    throwIfGenerationStopped();
    if (ttlMs <= 0 || !(await this.previews.completeStaged(preview, ttlMs))) {
      throw new CoordinationUnavailableError();
    }
  }

  // Resuming elsewhere is optional: the delivered preview must survive a miss.
  private async rememberAsLatest(preview: SpotifyPreview): Promise<void> {
    const ttlMs = Date.parse(preview.expiresAt) - Date.now();
    if (ttlMs <= 0) {
      return;
    }
    try {
      await this.previews.markLatest(preview, ttlMs);
    } catch {
      logPreviewDiagnostic(
        'latest_not_recorded',
        Boolean(preview.interruption),
      );
    }
  }

  private async recordManualRetry(
    userId: string,
    previewId: string,
  ): Promise<void> {
    const retry = await this.previews.find(previewId);
    throwIfGenerationStopped();
    const preview =
      retry?.ownerUserId === userId
        ? readableLivePreview(retry, userId, new Date())
        : null;
    if (preview?.interruption) {
      recordInterruptedPreviewAction(
        'manual_retry',
        preview.interruption.deliveredTrackCount,
      );
      assertInterruptedPreviewCooldown(preview.interruption);
    }
  }
}

function assertWithinSizeCap(preview: SpotifyPreview): void {
  if (Buffer.byteLength(JSON.stringify(preview)) > SPOTIFY_PREVIEW_MAX_BYTES) {
    throw new CoordinationUnavailableError();
  }
}
