import { Controller, Delete, Get, Query, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  StatsArtistImagesQuerySchema,
  UsageRankingQuerySchema,
  type StatsArtistImagesQuery,
  type UsageRankingQuery,
} from '@melofuse/contracts';
import { JwtAuthGuard } from '@/infrastructure/auth/jwt-auth.guard';
import { CurrentUser } from '@/presentation/decorators/current-user.decorator';
import { User } from '@/domain/user/user.entity';
import { GetUserStatsUseCase } from '@/application/use-cases/get-user-stats.use-case';
import { GetUsageRankingUseCase } from '@/application/use-cases/get-usage-ranking.use-case';
import { ResetUserStatsUseCase } from '@/application/use-cases/reset-user-stats.use-case';
import { GetStatsArtistImagesUseCase } from '@/application/use-cases/get-stats-artist-images.use-case';
import { SpotifyIndependent } from '@/presentation/guards/spotify-access.guard';
import { TermsExempt } from '@/presentation/guards/terms-acceptance.guard';
import { ZodValidationPipe } from '@/presentation/pipes/zod-validation.pipe';

@ApiTags('stats')
@ApiCookieAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/stats')
export class StatsController {
  constructor(
    private readonly getStats: GetUserStatsUseCase,
    private readonly getRanking: GetUsageRankingUseCase,
    private readonly resetStats: ResetUserStatsUseCase,
    private readonly getArtistImages: GetStatsArtistImagesUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Usage insights (artists/genres). Independent of the playlist Library.',
  })
  get(@CurrentUser() user: User) {
    return this.getStats.execute(user.id);
  }

  @Get('rankings')
  @ApiOperation({ summary: 'One page of the artist or genre ranking' })
  rankings(
    @CurrentUser() user: User,
    @Query(new ZodValidationPipe(UsageRankingQuerySchema))
    query: UsageRankingQuery,
  ) {
    return this.getRanking.execute(user.id, query);
  }

  @Get('artist-images')
  @ApiOperation({
    summary: 'Current Spotify images for one page of ranked artists',
  })
  artistImages(
    @CurrentUser() user: User,
    @Query(new ZodValidationPipe(StatsArtistImagesQuerySchema))
    { offset }: StatsArtistImagesQuery,
  ) {
    return this.getArtistImages.execute(user.id, offset);
  }

  @Delete()
  @SpotifyIndependent()
  @TermsExempt()
  @ApiOperation({
    summary: 'Reset usage insights (seed rankings and mix counters).',
  })
  reset(@CurrentUser() user: User) {
    return this.resetStats.execute(user.id);
  }
}
