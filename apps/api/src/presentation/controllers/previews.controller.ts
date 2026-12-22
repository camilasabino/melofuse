import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  GenerateDiscoverRequestSchema,
  GenerateMixRequestSchema,
  SaveToSpotifyRequestSchema,
  SpotifyPreviewIdSchema,
  SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE,
  SPOTIFY_INTERRUPTED_RETRY_HEADER,
  type LatestSpotifyPreviewDto,
  type SpotifyPreviewDto,
  type SpotifyPreviewStateDto,
} from '@melofuse/contracts';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import { JwtAuthGuard } from '@/infrastructure/auth/jwt-auth.guard';
import { CreateSpotifyPreviewUseCase } from '@/application/use-cases/create-spotify-preview.use-case';
import { GetLatestSpotifyPreviewUseCase } from '@/application/use-cases/get-latest-spotify-preview.use-case';
import { GetSpotifyPreviewUseCase } from '@/application/use-cases/get-spotify-preview.use-case';
import { SaveSpotifyPreviewUseCase } from '@/application/use-cases/save-spotify-preview.use-case';
import { PreviewError } from '@/domain/errors/preview.error';
import type { User } from '@/domain/user/user.entity';
import { CurrentUser } from '@/presentation/decorators/current-user.decorator';
import {
  acceptsNdjson,
  writeNdjsonGeneration,
} from '@/presentation/http/ndjson-generation';
import { cancelOnClientDisconnect } from '@/presentation/http/client-disconnect';
import { ZodValidationPipe } from '@/presentation/pipes/zod-validation.pipe';
import { LimitGenerationConcurrency } from '@/presentation/request-limits/generation-concurrency.interceptor';
import { RateLimit } from '@/presentation/request-limits/rate-limit.guard';

type MixRequest = z.output<typeof GenerateMixRequestSchema>;
type DiscoverRequest = z.output<typeof GenerateDiscoverRequestSchema>;
type SaveBody = z.output<typeof SaveToSpotifyRequestSchema>;

@ApiTags('previews')
@ApiCookieAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/previews')
export class PreviewsController {
  constructor(
    private readonly createPreview: CreateSpotifyPreviewUseCase,
    private readonly getPreview: GetSpotifyPreviewUseCase,
    private readonly savePreview: SaveSpotifyPreviewUseCase,
    private readonly getLatestPreview: GetLatestSpotifyPreviewUseCase,
  ) {}

  @Post('mix')
  @RateLimit('generation')
  @LimitGenerationConcurrency()
  @ApiOperation({ summary: 'Generate a Spotify Mode mix preview' })
  generateMix(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(GenerateMixRequestSchema)) body: MixRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(user.id, body, req, res);
  }

  @Post('discover')
  @RateLimit('generation')
  @LimitGenerationConcurrency()
  @ApiOperation({ summary: 'Generate a Spotify Mode discovery preview' })
  generateDiscover(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(GenerateDiscoverRequestSchema))
    body: DiscoverRequest,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(user.id, body, req, res);
  }

  @Get('latest')
  @ApiOperation({ summary: 'Read your latest unsaved preview' })
  latest(
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
    @Headers('accept') accept?: string,
  ): Promise<LatestSpotifyPreviewDto> {
    res.vary('Accept');
    return this.getLatestPreview.execute({
      userId: user.id,
      supportsInterruption: acceptsInterruptedPreview(accept),
    });
  }

  @Get(':previewId')
  @ApiOperation({ summary: 'Read a preview and its save outcome' })
  find(
    @CurrentUser() user: User,
    @Param('previewId') previewId: string,
    @Res({ passthrough: true }) res: Response,
    @Headers('accept') accept?: string,
  ): Promise<SpotifyPreviewStateDto> {
    res.vary('Accept');
    return this.getPreview.execute({
      previewId: requirePreviewId(previewId),
      userId: user.id,
      supportsInterruption: acceptsInterruptedPreview(accept),
    });
  }

  @Post(':previewId/save')
  @HttpCode(HttpStatus.OK)
  @LimitGenerationConcurrency()
  @ApiOperation({ summary: 'Save a preview to Spotify' })
  save(
    @CurrentUser() user: User,
    @Param('previewId') previewId: string,
    @Body(new ZodValidationPipe(SaveToSpotifyRequestSchema)) body: SaveBody,
  ): Promise<SpotifyPreviewStateDto> {
    return this.savePreview.execute({
      previewId: requirePreviewId(previewId),
      userId: user.id,
      name: body.name,
      coverImageBase64: body.coverImageBase64,
      persistToLibrary: body.persistToLibrary,
      trackSelection: body.trackSelection,
      confirmInterruptedTrackCount: body.confirmInterruptedTrackCount,
    });
  }

  private respond(
    userId: string,
    request: MixRequest | DiscoverRequest,
    req: Request,
    res: Response,
  ): Promise<SpotifyPreviewDto | void> {
    const supportsInterruption =
      request.kind === 'artist_mix' &&
      acceptsInterruptedPreview(req.get('Accept'));
    const retry = SpotifyPreviewIdSchema.safeParse(
      req.get(SPOTIFY_INTERRUPTED_RETRY_HEADER),
    );
    const retryPreviewId =
      supportsInterruption && retry.success ? retry.data : undefined;

    return cancelOnClientDisconnect(res, async () => {
      if (!acceptsNdjson(req)) {
        return this.createPreview.execute(
          { userId, request },
          {
            supportsInterruption,
            retryPreviewId,
          },
        );
      }
      await writeNdjsonGeneration(res, (onProgress) =>
        this.createPreview.execute(
          { userId, request },
          {
            onProgress,
            supportsInterruption,
            retryPreviewId,
          },
        ),
      );
    });
  }
}

function acceptsInterruptedPreview(accept: string | undefined): boolean {
  return (
    accept
      ?.split(',')
      .some(
        (mediaType) =>
          mediaType.trim() === SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE,
      ) ?? false
  );
}

function requirePreviewId(previewId: string): string {
  if (!SpotifyPreviewIdSchema.safeParse(previewId).success) {
    throw PreviewError.notFound();
  }
  return previewId;
}
