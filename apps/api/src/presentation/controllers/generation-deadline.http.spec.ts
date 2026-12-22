import {
  Logger,
  type CanActivate,
  type ExecutionContext,
  type INestApplication,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import {
  ApiErrorResponseSchema,
  SpotifyPreviewStreamEventSchema,
} from '@melofuse/contracts';
import { CreationUsageRecorder } from '@/application/services/creation-usage-recorder.service';
import {
  holdUntilSettled,
  unlessStopped,
} from '@/application/services/generation-cancellation';
import { CreateSpotifyPreviewUseCase } from '@/application/use-cases/create-spotify-preview.use-case';
import { GeneratePlaylistUseCase } from '@/application/use-cases/generate-playlist.use-case';
import { GetLatestSpotifyPreviewUseCase } from '@/application/use-cases/get-latest-spotify-preview.use-case';
import { GetSpotifyPreviewUseCase } from '@/application/use-cases/get-spotify-preview.use-case';
import { SaveSpotifyPreviewUseCase } from '@/application/use-cases/save-spotify-preview.use-case';
import {
  createWorld,
  titles,
} from '@/application/use-cases/generation-harness.testing';
import { memoryPreviewRepository } from '@/application/use-cases/spotify-preview-world.testing';
import { SPOTIFY_PREVIEW_REPOSITORY } from '@/domain/repositories/spotify-preview.repository.port';
import { USAGE_STATS_REPOSITORY } from '@/domain/repositories/usage-stats.repository.port';
import { JwtAuthGuard } from '@/infrastructure/auth/jwt-auth.guard';
import { GlobalExceptionFilter } from '@/presentation/filters/global-exception.filter';
import { OriginCsrfGuard } from '@/presentation/guards/origin-csrf.guard';
import { createBodyParser } from '@/presentation/http/body-limits';
import { listenOnLoopback } from '@/presentation/http/loopback.testing';
import { DEFAULT_GENERATION_CONCURRENCY } from '@/presentation/request-limits/request-limits.config';
import { inMemoryRequestLimitProviders } from '@/presentation/request-limits/request-limits.testing';
import { waitUntil } from '@/wait-until.testing';
import { PreviewsController } from './previews.controller';

jest.mock('@/application/services/generation-deadline.policy', () => ({
  GENERATION_DEADLINE_MS: 120,
}));

const ORIGIN = 'http://127.0.0.1:5173';
const SADE = { id: '7kQp2NxR4vTe', name: 'Sade' };
const MIX_BODY = {
  kind: 'artist_mix',
  artistIds: [SADE.id],
  artists: [SADE],
  tracksPerSeed: 4,
  popularity: 'balanced',
};

class UserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    context.switchToHttp().getRequest<{ user?: { id: string } }>().user = {
      id: 'user-1',
    };
    return true;
  }
}

type NdjsonStream = {
  setEncoding(encoding: 'utf8'): void;
  on(event: 'data', listener: (chunk: string) => void): void;
  on(event: 'end', listener: () => void): void;
};

function readNdjson(
  res: unknown,
  callback: (error: Error | null, body: string) => void,
): void {
  const stream = res as NdjsonStream;
  let data = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk: string) => {
    data += chunk;
  });
  stream.on('end', () => callback(null, data));
}

describe('generation deadline over HTTP', () => {
  let app: INestApplication;
  let generation: ReturnType<typeof createWorld>;
  let repository: ReturnType<typeof memoryPreviewRepository>;
  let usageStats: { recordCreation: jest.Mock };
  let stalled: boolean;
  let sentRequest: Promise<void> | null;
  let releaseStall: () => void;

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  beforeEach(async () => {
    generation = createWorld({
      artists: [SADE],
      artistCharts: { Sade: titles('Sade', 8) },
    });
    repository = memoryPreviewRepository();
    usageStats = { recordCreation: jest.fn(() => Promise.resolve()) };
    stalled = false;
    sentRequest = null;
    const gate = new Promise<void>((resolve) => {
      releaseStall = resolve;
    });
    const resolveTrack =
      generation.catalog.resolveTrack.getMockImplementation();
    generation.catalog.resolveTrack.mockImplementation(async (...args) => {
      if (stalled) {
        if (sentRequest) {
          void holdUntilSettled(sentRequest);
        }
        await unlessStopped(gate);
      }
      return resolveTrack!(...args);
    });

    const module = await Test.createTestingModule({
      controllers: [PreviewsController],
      providers: [
        CreateSpotifyPreviewUseCase,
        CreationUsageRecorder,
        { provide: USAGE_STATS_REPOSITORY, useValue: usageStats },
        {
          provide: GeneratePlaylistUseCase,
          useValue: new GeneratePlaylistUseCase(
            generation.artistMix,
            generation.genreMix,
            generation.discover,
          ),
        },
        { provide: GetSpotifyPreviewUseCase, useValue: {} },
        { provide: GetLatestSpotifyPreviewUseCase, useValue: {} },
        { provide: SaveSpotifyPreviewUseCase, useValue: {} },
        { provide: SPOTIFY_PREVIEW_REPOSITORY, useValue: repository },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => (key === 'FRONTEND_URL' ? ORIGIN : undefined),
          },
        },
        OriginCsrfGuard,
        { provide: APP_GUARD, useExisting: OriginCsrfGuard },
        ...inMemoryRequestLimitProviders({
          concurrency: { ...DEFAULT_GENERATION_CONCURRENCY, perClient: 1 },
        }),
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(new UserGuard())
      .compile();

    app = module.createNestApplication({ logger: false, bodyParser: false });
    app.use(createBodyParser());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await listenOnLoopback(app);
  });

  afterEach(async () => {
    releaseStall();
    await app.close();
  });

  function mix() {
    return request(app.getHttpServer() as Server)
      .post('/api/previews/mix')
      .set('Origin', ORIGIN);
  }

  async function waitForFreeSlot(): Promise<void> {
    let status = 429;
    while (status === 429) {
      const res = await mix().send({});
      status = res.status;
    }
  }

  it('answers 504 with the typed code, stores nothing and frees the slot', async () => {
    stalled = true;
    const create = jest.spyOn(repository, 'create');

    const res = await mix().send(MIX_BODY).expect(504);

    expect(ApiErrorResponseSchema.parse(res.body)).toMatchObject({
      statusCode: 504,
      code: 'GENERATION_DEADLINE_EXCEEDED',
    });
    expect(create).not.toHaveBeenCalled();
    expect(usageStats.recordCreation).not.toHaveBeenCalled();
    stalled = false;
    await mix().send(MIX_BODY).expect(201);
  });

  it('keeps the slot until the request it already sent settles', async () => {
    stalled = true;
    let settleSent!: () => void;
    sentRequest = new Promise<void>((resolve) => {
      settleSent = resolve;
    });
    const first = mix()
      .send(MIX_BODY)
      .then((res) => res);

    await waitUntil(
      () => generation.catalog.resolveTrack.mock.calls.length > 0,
      'the stalled lookup',
    );
    await new Promise((resolve) => setTimeout(resolve, 300));
    const whileDraining = await mix().send(MIX_BODY);
    settleSent();
    const answered = await first;
    stalled = false;
    sentRequest = null;

    expect(whileDraining.status).toBe(429);
    expect(answered.status).toBe(504);
    await waitForFreeSlot();
    await mix().send(MIX_BODY).expect(201);
  });

  it('ends the NDJSON stream with the typed error event', async () => {
    stalled = true;
    const create = jest.spyOn(repository, 'create');

    const res = await mix()
      .set('Accept', 'application/x-ndjson')
      .send(MIX_BODY)
      .buffer(true)
      .parse(readNdjson)
      .expect(200);

    const events = (res.body as string)
      .split('\n')
      .filter(Boolean)
      .map((line) => SpotifyPreviewStreamEventSchema.parse(JSON.parse(line)));
    expect(events.filter((event) => event.type === 'error')).toHaveLength(1);
    expect(events[events.length - 1]).toMatchObject({
      type: 'error',
      statusCode: 504,
      code: 'GENERATION_DEADLINE_EXCEEDED',
    });
    expect(create).not.toHaveBeenCalled();
  });
});
