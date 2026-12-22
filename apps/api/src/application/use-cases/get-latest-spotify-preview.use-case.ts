import { Inject, Injectable } from '@nestjs/common';
import type { LatestSpotifyPreviewDto } from '@melofuse/contracts';
import { PreviewError } from '@/domain/errors/preview.error';
import {
  SPOTIFY_PREVIEW_REPOSITORY,
  type SpotifyPreviewRepositoryPort,
} from '@/domain/repositories/spotify-preview.repository.port';
import { toSpotifyPreviewPlaylistResponse } from '@/application/dto/spotify-preview-response.dto';
import { readableLivePreview } from '@/application/services/spotify-preview-access';

@Injectable()
export class GetLatestSpotifyPreviewUseCase {
  constructor(
    @Inject(SPOTIFY_PREVIEW_REPOSITORY)
    private readonly previews: SpotifyPreviewRepositoryPort,
  ) {}

  async execute(command: {
    userId: string;
    supportsInterruption?: boolean;
  }): Promise<LatestSpotifyPreviewDto> {
    const previewId = await this.previews.findLatestId(command.userId);
    if (!previewId || (await this.previews.findDestination(previewId))) {
      throw PreviewError.notFound();
    }
    const preview = readableLivePreview(
      await this.previews.find(previewId),
      command.userId,
      new Date(),
    );
    if (
      !preview?.request ||
      (preview.interruption && !command.supportsInterruption)
    ) {
      throw PreviewError.notFound();
    }
    return {
      previewId: preview.id,
      createdAt: preview.createdAt,
      expiresAt: preview.expiresAt,
      playlist: toSpotifyPreviewPlaylistResponse(preview.playlist),
      ...(preview.interruption ? { interruption: preview.interruption } : {}),
      request: preview.request,
    };
  }
}
