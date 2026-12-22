import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { GetStatsArtistImagesUseCase } from '@/application/use-cases/get-stats-artist-images.use-case';
import { GetUsageRankingUseCase } from '@/application/use-cases/get-usage-ranking.use-case';
import { GetUserStatsUseCase } from '@/application/use-cases/get-user-stats.use-case';
import { ResetUserStatsUseCase } from '@/application/use-cases/reset-user-stats.use-case';
import { User } from '@/domain/user/user.entity';
import { JwtAuthGuard } from '@/infrastructure/auth/jwt-auth.guard';
import { GlobalExceptionFilter } from '@/presentation/filters/global-exception.filter';
import { listenOnLoopback } from '@/presentation/http/loopback.testing';
import { StatsController } from './stats.controller';

const SESSION_USER = User.create({
  id: 'session-user',
  spotifyId: 'spotify-session-user',
  displayName: 'Listener',
});

describe('Stats ranking pages over HTTP', () => {
  const ranking = { execute: jest.fn() };
  const images = { execute: jest.fn() };
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [StatsController],
      providers: [
        { provide: GetUserStatsUseCase, useValue: { execute: jest.fn() } },
        { provide: ResetUserStatsUseCase, useValue: { execute: jest.fn() } },
        { provide: GetUsageRankingUseCase, useValue: ranking },
        { provide: GetStatsArtistImagesUseCase, useValue: images },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => { getRequest: () => { user?: User } };
        }) => {
          context.switchToHttp().getRequest().user = SESSION_USER;
          return true;
        },
      })
      .compile();

    app = module.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    await listenOnLoopback(app);
  });

  beforeEach(() => {
    ranking.execute.mockReset().mockResolvedValue({ items: [], total: 0 });
    images.execute.mockReset().mockResolvedValue({ images: {}, urls: {} });
  });

  afterAll(() => app.close());

  function get(path: string) {
    return request(app.getHttpServer() as Server).get(path);
  }

  it('reads the ranking of the session user, whatever the query says', async () => {
    await get(
      '/api/stats/rankings?kind=genre&offset=20&userId=someone-else&limit=500',
    ).expect(200, { items: [], total: 0 });

    expect(ranking.execute).toHaveBeenCalledWith('session-user', {
      kind: 'genre',
      offset: 20,
    });
  });

  it.each([
    '/api/stats/rankings',
    '/api/stats/rankings?kind=album',
    '/api/stats/rankings?kind=artist&offset=-1',
    '/api/stats/rankings?kind=artist&offset=1.5',
    '/api/stats/rankings?kind=artist&offset=ten',
    '/api/stats/artist-images?offset=-1',
  ])('rejects %s', async (path) => {
    const response = await get(path).expect(400);

    expect(response.body).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(ranking.execute).not.toHaveBeenCalled();
    expect(images.execute).not.toHaveBeenCalled();
  });

  it.each([
    ['/api/stats/artist-images', 0],
    ['/api/stats/artist-images?offset=10', 10],
  ])('asks for the images of the page in %s', async (path, offset) => {
    await get(path).expect(200);

    expect(images.execute).toHaveBeenCalledWith('session-user', offset);
  });
});
