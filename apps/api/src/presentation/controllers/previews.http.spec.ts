import { CreationUsageRecorder } from '@/application/services/creation-usage-recorder.service';
import { PROVIDER_QUOTA } from '@/domain/repositories/provider-quota.port';
import {
  Logger,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
  type INestApplication,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import {
  ApiErrorResponseSchema,
  LatestSpotifyPreviewSchema,
  SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE,
  SPOTIFY_INTERRUPTED_RETRY_HEADER,
  SpotifyPreviewSchema,
  SpotifyPreviewStateSchema,
  SpotifyPreviewStreamEventSchema,
  type SpotifyPreviewDto,
  type SpotifyPreviewStreamEvent,
} from '@melofuse/contracts';
import { syntheticJpegBase64 } from '@/domain/playlist/synthetic-playlist-cover';
import { currentCancellationSignal } from '@/application/services/generation-cancellation';
import { PublishPlaylistService } from '@/application/services/publish-playlist.service';
import { SpotifyPublicationRunner } from '@/application/services/spotify-publication.runner';
import { CreateSpotifyPreviewUseCase } from '@/application/use-cases/create-spotify-preview.use-case';
import { GeneratePlaylistUseCase } from '@/application/use-cases/generate-playlist.use-case';
import { GetLatestSpotifyPreviewUseCase } from '@/application/use-cases/get-latest-spotify-preview.use-case';
import { GetSpotifyPreviewUseCase } from '@/application/use-cases/get-spotify-preview.use-case';
import { SaveSpotifyPreviewUseCase } from '@/application/use-cases/save-spotify-preview.use-case';
import {
  createWorld as createGenerationWorld,
  titles,
} from '@/application/use-cases/generation-harness.testing';
import { memoryPreviewRepository } from '@/application/use-cases/spotify-preview-world.testing';
import { ProviderOutcomeUnknownError } from '@/domain/errors/provider-outcome-unknown.error';
import { SpotifyProviderError } from '@/domain/errors/spotify-provider.error';
import type { Playlist } from '@/domain/playlist/playlist.entity';
import { MUSIC_PROVIDER_FACTORY } from '@/domain/repositories/music-provider.factory.port';
import { PLAYLIST_REPOSITORY } from '@/domain/repositories/playlist.repository.port';
import { SPOTIFY_PREVIEW_REPOSITORY } from '@/domain/repositories/spotify-preview.repository.port';
import { USAGE_STATS_REPOSITORY } from '@/domain/repositories/usage-stats.repository.port';
import { USER_REPOSITORY } from '@/domain/repositories/user.repository.port';
import { User } from '@/domain/user/user.entity';
import { createSpotifyQuotaError } from '@/infrastructure/spotify/spotify-quota-error';
import { JwtAuthGuard } from '@/infrastructure/auth/jwt-auth.guard';
import { GlobalExceptionFilter } from '@/presentation/filters/global-exception.filter';
import { OriginCsrfGuard } from '@/presentation/guards/origin-csrf.guard';
import { createBodyParser } from '@/presentation/http/body-limits';
import { listenOnLoopback } from '@/presentation/http/loopback.testing';
import { requestCorrelation } from '@/presentation/http/request-correlation';
import { DEFAULT_RATE_LIMITS } from '@/presentation/request-limits/request-limits.config';
import { inMemoryRequestLimitProviders } from '@/presentation/request-limits/request-limits.testing';
import { waitUntil } from '@/wait-until.testing';
import { PreviewsController } from './previews.controller';

const ORIGIN = 'http://127.0.0.1:5173';
const USER_HEADER = 'x-test-user';
const SPOTIFY = {
  id: 'spotify-playlist-1',
  url: 'https://open.spotify.com/playlist/spotify-playlist-1',
};

const SADE = { id: '7kQp2NxR4vTe', name: 'Sade' };

const MIX_BODY = {
  kind: 'artist_mix',
  artistIds: [SADE.id],
  artists: [SADE],
  tracksPerSeed: 4,
  popularity: 'balanced',
};

class HeaderAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: { id: string };
    }>();
    const id = req.headers[USER_HEADER];
    if (!id) {
      throw new UnauthorizedException();
    }
    req.user = { id };
    return true;
  }
}

type ResponseBody = {
  code?: string;
  destination?: { status?: string } | null;
};

function bodyOf(res: { body: unknown }): ResponseBody {
  return res.body as ResponseBody;
}

function makeUser(id: string): User {
  return User.create({
    id,
    spotifyId: `spotify-${id}`,
    displayName: id,
  });
}

function createWorld(
  options: {
    charts?: Record<string, string[]>;
    similarArtists?: string[];
    repository?: ReturnType<typeof memoryPreviewRepository>;
  } = {},
) {
  const generation = createGenerationWorld({
    artists: [SADE],
    artistCharts: options.charts ?? { Sade: titles('Sade', 8) },
    similarArtists: options.similarArtists,
  });
  const provider = {
    createPlaylist: jest.fn(() =>
      Promise.resolve({ id: SPOTIFY.id, url: SPOTIFY.url }),
    ),
    addTracksToPlaylist: jest.fn((_id: string, _uris: string[]) =>
      Promise.resolve(),
    ),
    uploadPlaylistCover: jest.fn(() => Promise.resolve()),
    getPlaylistSnapshot: jest.fn(() =>
      Promise.resolve({
        id: SPOTIFY.id,
        name: 'snapshot',
        url: SPOTIFY.url,
        trackCount: 0,
        totalDurationMs: 0,
        imageUrl: null,
      }),
    ),
  };
  const users = {
    findById: jest.fn((id: string) =>
      Promise.resolve(id.startsWith('user-') ? makeUser(id) : null),
    ),
  };
  const usageStats = { recordCreation: jest.fn(() => Promise.resolve()) };
  const playlists = {
    save: jest.fn((playlist: Playlist) => Promise.resolve(playlist)),
  };
  const repository = options.repository ?? memoryPreviewRepository();
  return { generation, provider, users, usageStats, playlists, repository };
}

type World = ReturnType<typeof createWorld>;

async function createApp(world: World): Promise<INestApplication> {
  const module = await Test.createTestingModule({
    controllers: [PreviewsController],
    providers: [
      CreateSpotifyPreviewUseCase,
      CreationUsageRecorder,
      GetSpotifyPreviewUseCase,
      GetLatestSpotifyPreviewUseCase,
      SaveSpotifyPreviewUseCase,
      { provide: PROVIDER_QUOTA, useValue: { assertAvailable: jest.fn() } },
      SpotifyPublicationRunner,
      PublishPlaylistService,
      {
        provide: GeneratePlaylistUseCase,
        useValue: new GeneratePlaylistUseCase(
          world.generation.artistMix,
          world.generation.genreMix,
          world.generation.discover,
        ),
      },
      { provide: SPOTIFY_PREVIEW_REPOSITORY, useValue: world.repository },
      {
        provide: MUSIC_PROVIDER_FACTORY,
        useValue: { forUser: () => world.provider },
      },
      { provide: USER_REPOSITORY, useValue: world.users },
      { provide: USAGE_STATS_REPOSITORY, useValue: world.usageStats },
      { provide: PLAYLIST_REPOSITORY, useValue: world.playlists },
      {
        provide: ConfigService,
        useValue: {
          get: (key: string) => (key === 'FRONTEND_URL' ? ORIGIN : undefined),
        },
      },
      OriginCsrfGuard,
      { provide: APP_GUARD, useExisting: OriginCsrfGuard },
      ...inMemoryRequestLimitProviders({
        rateLimits: {
          ...DEFAULT_RATE_LIMITS,
          generation: { ...DEFAULT_RATE_LIMITS.generation, limit: 100 },
        },
      }),
    ],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue(new HeaderAuthGuard())
    .compile();

  const app = module.createNestApplication({
    logger: false,
    bodyParser: false,
  });
  app.use(requestCorrelation);
  app.use(createBodyParser());
  app.useGlobalFilters(new GlobalExceptionFilter());
  await listenOnLoopback(app);
  return app;
}

function parseEvents(body: string): SpotifyPreviewStreamEvent[] {
  return body
    .split('\n')
    .filter(Boolean)
    .map((line) => SpotifyPreviewStreamEventSchema.parse(JSON.parse(line)));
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

describe('Spotify previews over HTTP', () => {
  let world: World;
  let app: INestApplication;

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  beforeEach(async () => {
    world = createWorld();
    app = await createApp(world);
  });

  afterEach(async () => {
    await app.close();
  });

  function server(): Server {
    return app.getHttpServer() as Server;
  }

  function post(path: string, user: string | null = 'user-1') {
    const call = request(server()).post(path).set('Origin', ORIGIN);
    return user ? call.set(USER_HEADER, user) : call;
  }

  function get(path: string, user: string | null = 'user-1') {
    const call = request(server()).get(path);
    return user ? call.set(USER_HEADER, user) : call;
  }

  async function generate(user = 'user-1'): Promise<SpotifyPreviewDto> {
    const res = await post('/api/previews/mix', user)
      .send(MIX_BODY)
      .expect(201);
    return SpotifyPreviewSchema.parse(res.body);
  }

  function save(previewId: string, user = 'user-1', body: object = {}) {
    return post(`/api/previews/${previewId}/save`, user).send({
      name: 'Late night',
      persistToLibrary: true,
      ...body,
    });
  }

  function spotifyWrites(): number {
    return (
      world.provider.createPlaylist.mock.calls.length +
      world.provider.addTracksToPlaylist.mock.calls.length +
      world.provider.uploadPlaylistCover.mock.calls.length +
      world.playlists.save.mock.calls.length
    );
  }

  describe('interrupted Artist Mix previews', () => {
    function stopAfterTwo(retryAfterSeconds: number | null = null) {
      const resolve = world.generation.resolveTrack.getMockImplementation()!;
      let attempts = 0;
      world.generation.resolveTrack.mockImplementation(async (...args) => {
        if (++attempts % 3 === 0) {
          throw createSpotifyQuotaError({
            retryAfterSeconds,
            retryAfterSource: retryAfterSeconds === null ? null : 'melofuse',
          });
        }
        return resolve(...args);
      });
    }

    const interruptedMixBody = { ...MIX_BODY, popularity: 'popular' };

    function negotiatedMix() {
      return post('/api/previews/mix').set(
        'Accept',
        SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE,
      );
    }

    it('negotiates the JSON and NDJSON result and keeps legacy clients on the typed error', async () => {
      stopAfterTwo();
      const unsupported = await post('/api/previews/mix')
        .set('Accept', 'application/vnd.melofuse.interrupted-preview.v0+json')
        .send(interruptedMixBody)
        .expect(429);
      expect(unsupported.body).toMatchObject({ code: 'SPOTIFY_RATE_LIMITED' });

      const json = await negotiatedMix().send(interruptedMixBody).expect(201);
      const preview = SpotifyPreviewSchema.parse(json.body);
      expect(preview.interruption).toMatchObject({
        cause: 'rate_limit',
        requestedTrackCount: 4,
        deliveredTrackCount: 2,
      });

      const stream = await negotiatedMix()
        .set(
          'Accept',
          `application/x-ndjson, ${SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE}`,
        )
        .send(interruptedMixBody)
        .buffer(true)
        .parse(readNdjson)
        .expect(200);
      const terminals = parseEvents(stream.body as string).filter(
        (event) => event.type !== 'progress',
      );
      expect(terminals).toHaveLength(1);
      expect(terminals[0]).toMatchObject({
        type: 'result',
        playlist: {
          interruption: {
            code: 'SPOTIFY_RATE_LIMITED',
            deliveredTrackCount: 2,
          },
        },
      });
      expect(world.generation.resolveTrack).toHaveBeenCalledTimes(9);
      expect(spotifyWrites()).toBe(0);
    });

    it('recovers only for the capable owner and requires confirmation for the exact curated save', async () => {
      stopAfterTwo();
      const preview = SpotifyPreviewSchema.parse(
        (await negotiatedMix().send(interruptedMixBody).expect(201)).body,
      );
      const path = `/api/previews/${preview.previewId}`;
      await get(path).expect(404);
      await get(path, 'user-2')
        .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
        .expect(404);
      const recovered = await get(path)
        .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
        .expect('Vary', /Accept/i)
        .expect(200);
      expect(SpotifyPreviewStateSchema.parse(recovered.body)).toMatchObject({
        ...preview,
        destination: null,
      });

      await get('/api/previews/latest').expect(404);
      await get('/api/previews/latest', 'user-2')
        .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
        .expect(404);
      const offered = await get('/api/previews/latest')
        .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
        .expect('Vary', /Accept/i)
        .expect(200);
      expect(LatestSpotifyPreviewSchema.parse(offered.body)).toMatchObject({
        previewId: preview.previewId,
        interruption: preview.interruption,
      });

      const selected = preview.playlist.tracks[1];
      const trackSelection = [{ position: 2, trackId: selected.id }];
      const missing = await save(preview.previewId).expect(409);
      expect(missing.body).toMatchObject({
        code: 'PREVIEW_INTERRUPTED_CONFIRMATION_REQUIRED',
      });
      await save(preview.previewId, 'user-1', {
        confirmInterruptedTrackCount: 2,
      }).expect(409);
      await save(preview.previewId, 'user-1', {
        trackSelection,
        confirmInterruptedTrackCount: 2,
      }).expect(409);
      expect(spotifyWrites()).toBe(0);

      const saved = await save(preview.previewId, 'user-1', {
        trackSelection,
        confirmInterruptedTrackCount: 1,
      }).expect(200);
      expect(SpotifyPreviewStateSchema.parse(saved.body)).toMatchObject({
        interruption: preview.interruption,
        playlist: { name: 'Late night' },
        destination: { status: 'published', positions: [2] },
      });
      await save(preview.previewId, 'user-1', {
        trackSelection,
        confirmInterruptedTrackCount: 1,
      }).expect(200);
      expect(world.provider.addTracksToPlaylist).toHaveBeenCalledTimes(1);
      expect(world.provider.addTracksToPlaylist).toHaveBeenCalledWith(
        SPOTIFY.id,
        [selected.uri],
      );
      expect(world.playlists.save).toHaveBeenCalledTimes(1);
      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(1);
    });

    it('keeps a staged preview unreadable when the HTTP client disconnects during persistence', async () => {
      stopAfterTwo();
      const stage = world.repository.stage.bind(world.repository);
      const complete = jest.spyOn(world.repository, 'completeStaged');
      let staged: string | undefined;
      let generationSignal: AbortSignal | undefined;
      let release!: () => void;
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      jest
        .spyOn(world.repository, 'stage')
        .mockImplementation(async (preview, ttl) => {
          generationSignal = currentCancellationSignal();
          await stage(preview, ttl);
          staged = preview.id;
          await pending;
        });
      const client = new AbortController();
      const address = server().address();
      if (!address || typeof address === 'string') {
        throw new Error('Expected a loopback address');
      }
      const response = fetch(
        `http://127.0.0.1:${address.port}/api/previews/mix`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: ORIGIN,
            [USER_HEADER]: 'user-1',

            Accept: SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE,
          },
          body: JSON.stringify(interruptedMixBody),
          signal: client.signal,
        },
      ).catch((error: unknown) => error);

      try {
        await waitUntil(() => Boolean(staged), 'staged preview');
        await get(`/api/previews/${staged}`)
          .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
          .expect(404);
        await get('/api/previews/latest')
          .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
          .expect(404);
        client.abort();
        await response;
        await waitUntil(
          () => generationSignal?.aborted === true,
          'generation cancellation',
        );
      } finally {
        release();
      }

      await get(`/api/previews/${staged}`)
        .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
        .expect(404);
      expect(complete).not.toHaveBeenCalled();
      expect(spotifyWrites()).toBe(0);
      expect(world.usageStats.recordCreation).not.toHaveBeenCalled();
    });

    it('retains the preview and blocks confirmed saves and linked retries in its cooldown', async () => {
      stopAfterTwo(120);
      const preview = SpotifyPreviewSchema.parse(
        (await negotiatedMix().send(interruptedMixBody).expect(201)).body,
      );
      const trackSelection = preview.playlist.tracks.map(({ id }, index) => ({
        position: index + 1,
        trackId: id,
      }));
      const blocked = await save(preview.previewId, 'user-1', {
        trackSelection,
        confirmInterruptedTrackCount: 2,
      }).expect(429);
      expect(blocked.body).toMatchObject({
        code: 'SPOTIFY_RATE_LIMITED',
        details: { retryAfterSource: 'melofuse' },
      });
      expect(
        typeof ApiErrorResponseSchema.parse(blocked.body).details
          ?.retryAfterSeconds,
      ).toBe('number');
      await negotiatedMix()
        .set(SPOTIFY_INTERRUPTED_RETRY_HEADER, preview.previewId)
        .send(interruptedMixBody)
        .expect(429);
      await get(`/api/previews/${preview.previewId}`)
        .set('Accept', SPOTIFY_INTERRUPTED_PREVIEW_MEDIA_TYPE)
        .expect(200);
      expect(world.generation.resolveTrack).toHaveBeenCalledTimes(3);
      expect(spotifyWrites()).toBe(0);
      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(1);
    });

    it('counts a usable interrupted preview and its later retry separately', async () => {
      stopAfterTwo();
      const interrupted = SpotifyPreviewSchema.parse(
        (await negotiatedMix().send(interruptedMixBody).expect(201)).body,
      );

      await negotiatedMix()
        .set(SPOTIFY_INTERRUPTED_RETRY_HEADER, interrupted.previewId)
        .send(interruptedMixBody)
        .expect(201);

      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(2);
    });
  });

  describe('authentication', () => {
    it.each([
      ['POST', '/api/previews/mix'],
      ['POST', '/api/previews/discover'],
      ['GET', `/api/previews/${'A'.repeat(22)}`],
      ['POST', `/api/previews/${'A'.repeat(22)}/save`],
    ])('requires a session on %s %s', async (method, path) => {
      const call =
        method === 'GET'
          ? request(server()).get(path)
          : request(server()).post(path).set('Origin', ORIGIN).send({});

      const res = await call.expect(401);

      expect(res.body).toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' });
      expect(spotifyWrites()).toBe(0);
    });
  });

  describe('CSRF protection', () => {
    it.each([
      ['/api/previews/mix', MIX_BODY],
      ['/api/previews/discover', {}],
      [
        `/api/previews/${'A'.repeat(22)}/save`,
        { name: 'x', persistToLibrary: true },
      ],
    ])('rejects a POST to %s without a matching origin', async (path, body) => {
      await request(server())
        .post(path)
        .set(USER_HEADER, 'user-1')
        .send(body)
        .expect(403);
      await request(server())
        .post(path)
        .set(USER_HEADER, 'user-1')
        .set('Origin', 'https://evil.example')
        .send(body)
        .expect(403);
      expect(spotifyWrites()).toBe(0);
    });

    it('does not require an origin for reads', async () => {
      await get(`/api/previews/${'A'.repeat(22)}`).expect(404);
    });
  });

  describe('generation', () => {
    it('streams progress and ends with a strict preview result', async () => {
      const res = await post('/api/previews/mix')
        .set('Accept', 'application/x-ndjson')
        .send(MIX_BODY)
        .buffer(true)
        .parse(readNdjson)
        .expect(200);

      expect(res.headers['content-type']).toContain('application/x-ndjson');
      const events = parseEvents(res.body as string);
      const last = events[events.length - 1];
      expect(events.some((event) => event.type === 'progress')).toBe(true);
      expect(
        events.flatMap((event) =>
          event.type === 'progress' ? [event.phase] : [],
        ),
      ).not.toContain('publishing');
      expect(last.type).toBe('result');
      if (last.type === 'result') {
        expect(last.playlist.playlist.tracks).toHaveLength(4);
      }
    });

    it('counts the creation once without writing to Spotify or the Library', async () => {
      const preview = await generate();
      await get(`/api/previews/${preview.previewId}`).expect(200);

      expect(world.provider.createPlaylist).not.toHaveBeenCalled();
      expect(world.provider.addTracksToPlaylist).not.toHaveBeenCalled();
      expect(world.provider.uploadPlaylistCover).not.toHaveBeenCalled();
      expect(world.playlists.save).not.toHaveBeenCalled();
      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(1);
    });

    it('serves discover previews and rejects the wrong kind per route', async () => {
      const similar = ['Portishead', 'Morcheeba', 'Zero 7', 'Lamb', 'Bonobo'];
      world = createWorld({
        charts: {
          Sade: titles('Sade', 8),
          ...Object.fromEntries(similar.map((name) => [name, titles(name, 8)])),
        },
        similarArtists: similar,
      });
      await app.close();
      app = await createApp(world);

      await post('/api/previews/discover').send(MIX_BODY).expect(400);
      await post('/api/previews/mix')
        .send({
          kind: 'discover_artist',
          artistId: SADE.id,
          targetTrackCount: 5,
          popularity: 'balanced',
        })
        .expect(400);
      const res = await post('/api/previews/discover')
        .send({
          kind: 'discover_artist',
          artistId: SADE.id,
          artist: SADE,
          targetTrackCount: 3,
          popularity: 'balanced',
        })
        .expect(201);

      const preview = SpotifyPreviewSchema.parse(res.body);
      expect(preview.playlist.generation.kind).toBe('discover_artist');
      expect(preview.playlist.generation).not.toHaveProperty('maxArtists');
      expect(preview.playlist.tracks.length).toBeGreaterThan(0);
      expect(world.provider.createPlaylist).not.toHaveBeenCalled();
    });

    it('keeps the maximum of artists in the preview and rejects an impossible one before any provider call', async () => {
      const similar = ['Portishead', 'Morcheeba', 'Zero 7', 'Lamb', 'Bonobo'];
      world = createWorld({
        charts: Object.fromEntries(
          similar.map((name) => [name, titles(name, 8)]),
        ),
        similarArtists: similar,
      });
      await app.close();
      app = await createApp(world);
      const body = {
        kind: 'discover_artist',
        artistId: SADE.id,
        artist: SADE,
        targetTrackCount: 6,
        popularity: 'balanced',
      };

      const rejected = await post('/api/previews/discover')
        .send({ ...body, maxArtists: 7 })
        .expect(400);
      expect(bodyOf(rejected).code).toBe('VALIDATION_ERROR');
      expect(world.generation.spotify.calls).toHaveLength(0);
      expect(
        world.generation.discovery.getSimilarArtists,
      ).not.toHaveBeenCalled();

      const res = await post('/api/previews/discover')
        .send({ ...body, maxArtists: 2 })
        .expect(201);
      const preview = SpotifyPreviewSchema.parse(res.body);
      const read = await get(`/api/previews/${preview.previewId}`).expect(200);

      const reread = SpotifyPreviewStateSchema.parse(read.body);
      for (const playlist of [preview.playlist, reread.playlist]) {
        expect(playlist?.generation).toMatchObject({ maxArtists: 2 });
        expect(
          new Set(playlist?.tracks.map((track) => track.artistName)).size,
        ).toBe(2);
      }
    });

    it.each([
      { coverImageBase64: 'aGVsbG8=' },
      { persistToLibrary: false },
      { tracks: [] },
      { market: 'US' },
    ])('rejects %j on generation', async (extra) => {
      const res = await post('/api/previews/mix')
        .send({ ...MIX_BODY, ...extra })
        .expect(400);

      expect(bodyOf(res).code).toBe('VALIDATION_ERROR');
    });

    it('stores no preview and reports the typed error for an empty generation', async () => {
      world = createWorld({ charts: { Sade: [] } });
      await app.close();
      app = await createApp(world);
      const create = jest.spyOn(world.repository, 'create');

      const res = await post('/api/previews/mix').send(MIX_BODY).expect(422);

      expect(res.body).toMatchObject({ code: 'NO_TRACKS_FOUND' });
      expect(create).not.toHaveBeenCalled();
    });

    it('reports an empty generation as a stream error event', async () => {
      world = createWorld({ charts: { Sade: [] } });
      await app.close();
      app = await createApp(world);

      const res = await post('/api/previews/mix')
        .set('Accept', 'application/x-ndjson')
        .send(MIX_BODY)
        .buffer(true)
        .parse(readNdjson)
        .expect(200);

      const events = parseEvents(res.body as string);
      expect(events[events.length - 1]).toMatchObject({
        type: 'error',
        code: 'NO_TRACKS_FOUND',
      });
    });

    it('applies the 32kb body limit to generation', async () => {
      const res = await post('/api/previews/mix')
        .send({ ...MIX_BODY, filler: 'x'.repeat(40 * 1024) })
        .expect(413);

      expect(bodyOf(res).code).toBe('PAYLOAD_TOO_LARGE');
    });

    it('fails with 503 when the store is unavailable in production', async () => {
      world = createWorld({
        repository: memoryPreviewRepository('fail-closed'),
      });
      await app.close();
      app = await createApp(world);

      const res = await post('/api/previews/mix').send(MIX_BODY).expect(503);

      expect(res.body).toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
      expect(res.headers['retry-after']).toBeDefined();
    });
  });

  describe('reading a preview', () => {
    it('returns the stored playlist to its owner', async () => {
      const preview = await generate();

      const res = await get(`/api/previews/${preview.previewId}`).expect(200);

      const state = SpotifyPreviewStateSchema.parse(res.body);
      expect(state.destination).toBeNull();
      expect(state.playlist?.tracks.map((track) => track.uri)).toEqual(
        preview.playlist.tracks.map((track) => track.uri),
      );
    });

    it('answers unknown, malformed and foreign ids with the identical 404', async () => {
      const preview = await generate();
      const responses = await Promise.all([
        get(`/api/previews/${'Z'.repeat(22)}`),
        get('/api/previews/not-a-valid-id'),
        get(`/api/previews/${preview.previewId}`, 'user-2'),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(404);
        expect(res.body).toEqual({
          statusCode: 404,
          code: 'PREVIEW_NOT_FOUND',
          message: expect.any(String),
        });
      }
      expect(
        new Set(responses.map((res) => JSON.stringify(res.body))).size,
      ).toBe(1);
    });

    it('is not rate limited', async () => {
      const preview = await generate();

      for (let i = 0; i < 30; i += 1) {
        await get(`/api/previews/${preview.previewId}`).expect(200);
      }
    });
  });

  describe('reading the latest preview', () => {
    async function latest(user = 'user-1') {
      const res = await get('/api/previews/latest', user).expect(200);
      return LatestSpotifyPreviewSchema.parse(res.body);
    }

    it('returns the newest preview with its request and original expiry', async () => {
      await generate();
      const newest = await generate();

      const found = await latest();

      expect(found.previewId).toBe(newest.previewId);
      expect(found.expiresAt).toBe(newest.expiresAt);
      expect(found.playlist).toEqual(newest.playlist);
      expect(found.request).toMatchObject(MIX_BODY);
      expect((await latest()).expiresAt).toBe(newest.expiresAt);
    });

    it('requires a session', async () => {
      await get('/api/previews/latest', null).expect(401);
    });

    it('never returns the preview of another account', async () => {
      const mine = await generate('user-1');
      await get('/api/previews/latest', 'user-2').expect(404);

      const theirs = await generate('user-2');

      expect((await latest('user-1')).previewId).toBe(mine.previewId);
      expect((await latest('user-2')).previewId).toBe(theirs.previewId);
    });

    it('generates nothing, writes nothing to Spotify and counts nothing', async () => {
      await generate();
      world.usageStats.recordCreation.mockClear();
      const writes = spotifyWrites();

      await latest();

      expect(world.usageStats.recordCreation).not.toHaveBeenCalled();
      expect(spotifyWrites()).toBe(writes);
    });

    it('does not offer a saved preview, nor fall back to an older one', async () => {
      await generate();
      const newest = await generate();
      await save(newest.previewId).expect(200);

      await get('/api/previews/latest').expect(404);
    });

    it('stays on the newest preview when an older one is saved', async () => {
      const older = await generate();
      const newest = await generate();
      await save(older.previewId).expect(200);

      expect((await latest()).previewId).toBe(newest.previewId);
    });

    it('is gone once the preview expires', async () => {
      const preview = await generate();
      jest
        .spyOn(Date, 'now')
        .mockReturnValue(Date.parse(preview.expiresAt) + 1);

      await get('/api/previews/latest').expect(404);

      jest.restoreAllMocks();
    });

    it('keeps a preview stored without its request usable, but does not offer it', async () => {
      const preview = await generate();
      const find = world.repository.find.bind(world.repository);
      jest.spyOn(world.repository, 'find').mockImplementation(async (id) => {
        const record = await find(id);
        return record ? { ...record, request: undefined } : null;
      });

      await get('/api/previews/latest').expect(404);
      await get(`/api/previews/${preview.previewId}`).expect(200);
      await save(preview.previewId).expect(200);

      jest.restoreAllMocks();
    });

    it('delivers the preview even when the pointer cannot be written', async () => {
      jest
        .spyOn(world.repository, 'markLatest')
        .mockRejectedValue(new Error('unavailable'));

      await generate();

      await get('/api/previews/latest').expect(404);
    });
  });

  describe('a saved outcome that outlived its preview', () => {
    async function savedAndExpired(): Promise<string> {
      const preview = await generate();
      await save(preview.previewId).expect(200);
      jest.spyOn(world.repository, 'find').mockResolvedValue(null);
      return preview.previewId;
    }

    it('is returned to its owner', async () => {
      const previewId = await savedAndExpired();

      const res = await get(`/api/previews/${previewId}`).expect(200);

      const state = SpotifyPreviewStateSchema.parse(res.body);
      expect(state.playlist).toBeNull();
      expect(state.destination).toMatchObject({
        status: 'published',
        spotifyUrl: SPOTIFY.url,
      });
    });

    it('is indistinguishable from an unknown id for another user', async () => {
      const previewId = await savedAndExpired();

      const unknown = await get(
        `/api/previews/${'Z'.repeat(22)}`,
        'user-2',
      ).expect(404);
      const foreign = await get(`/api/previews/${previewId}`, 'user-2').expect(
        404,
      );

      expect(foreign.body).toEqual(unknown.body);
      expect(JSON.stringify(foreign.body)).not.toContain(SPOTIFY.url);
    });

    it('is not handed to another user who posts a save for it', async () => {
      const previewId = await savedAndExpired();

      const res = await save(previewId, 'user-2').expect(404);

      expect(bodyOf(res).code).toBe('PREVIEW_NOT_FOUND');
      expect(JSON.stringify(res.body)).not.toContain(SPOTIFY.url);
      expect(world.provider.createPlaylist).toHaveBeenCalledTimes(1);
    });
  });

  describe('saving a preview', () => {
    it('publishes exactly the stored tracks in order and returns the outcome', async () => {
      const preview = await generate();

      const res = await save(preview.previewId, 'user-1', {
        coverImageBase64: syntheticJpegBase64(),
        persistToLibrary: false,
      }).expect(200);

      const state = SpotifyPreviewStateSchema.parse(res.body);
      expect(state.destination).toEqual({
        status: 'published',
        spotifyUrl: SPOTIFY.url,
        savedToLibrary: false,
        spotifyId: SPOTIFY.id,
        coverUploadFailed: false,
      });
      expect(world.provider.createPlaylist).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Late night',
          description: preview.playlist.description,
        }),
      );
      expect(world.provider.addTracksToPlaylist).toHaveBeenCalledWith(
        SPOTIFY.id,
        preview.playlist.tracks.map((track) => track.uri),
      );
      expect(world.provider.uploadPlaylistCover).toHaveBeenCalledTimes(1);
      expect(world.playlists.save).not.toHaveBeenCalled();
      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(1);
    });

    it('publishes the curated selection and records its effective metadata in the Library', async () => {
      const preview = await generate();
      const { tracks } = preview.playlist;
      expect(tracks.length).toBeGreaterThan(1);
      const kept = tracks.slice(1);

      await save(preview.previewId, 'user-1', {
        trackSelection: kept.map((track, index) => ({
          position: index + 2,
          trackId: track.id,
        })),
      }).expect(200);

      expect(world.provider.addTracksToPlaylist).toHaveBeenCalledWith(
        SPOTIFY.id,
        kept.map((track) => track.uri),
      );
      const saved = world.playlists.save.mock.calls[0][0];
      expect(saved.trackCount).toBe(kept.length);
      expect(saved.totalDurationMs).toBe(
        kept.reduce((total, track) => total + track.durationMs, 0),
      );
      expect(saved.generation).toEqual(preview.playlist.generation);
    });

    it('rejects an invalid or foreign selection with 422 and no Spotify writes', async () => {
      const preview = await generate();
      const [first] = preview.playlist.tracks;

      const foreign = await save(preview.previewId, 'user-1', {
        trackSelection: [{ position: 1, trackId: `${first.id}x` }],
      }).expect(422);
      await save(preview.previewId, 'user-1', { trackSelection: [] }).expect(
        400,
      );

      expect(foreign.body).toMatchObject({ code: 'TRACK_SELECTION_INVALID' });
      expect(spotifyWrites()).toBe(0);
    });

    it('answers another user with not found even with a valid selection', async () => {
      const preview = await generate();
      const [first] = preview.playlist.tracks;

      await save(preview.previewId, 'user-2', {
        trackSelection: [{ position: 1, trackId: first.id }],
      }).expect(404);

      expect(spotifyWrites()).toBe(0);
    });

    it('does not query the catalog or Last.fm while saving', async () => {
      const preview = await generate();
      const calls = () =>
        world.generation.catalog.resolveTrack.mock.calls.length +
        world.generation.catalog.searchTracks.mock.calls.length +
        world.generation.discovery.getTopTracksForArtist.mock.calls.length +
        world.generation.discovery.getSimilarArtists.mock.calls.length;
      const before = calls();

      await save(preview.previewId).expect(200);

      expect(calls()).toBe(before);
    });

    it.each([
      { tracks: [{ uri: 'spotify:track:evil' }] },
      { seeds: [] },
      { generation: {} },
      { description: 'hijack' },
      { kind: 'artist_mix' },
    ])('rejects client-supplied content %j', async (extra) => {
      const preview = await generate();

      const res = await save(preview.previewId, 'user-1', extra).expect(400);

      expect(bodyOf(res).code).toBe('VALIDATION_ERROR');
      expect(world.provider.createPlaylist).not.toHaveBeenCalled();
    });

    it('rejects an invalid name', async () => {
      const preview = await generate();

      await save(preview.previewId, 'user-1', { name: '   ' }).expect(400);
      await save(preview.previewId, 'user-1', { name: 'x'.repeat(101) }).expect(
        400,
      );
    });

    it('applies the 512kb body limit', async () => {
      const preview = await generate();

      await save(preview.previewId, 'user-1', {
        coverImageBase64: 'a'.repeat(600 * 1024),
      }).expect(413);
      expect(world.provider.createPlaylist).not.toHaveBeenCalled();
    });

    it('returns the stored outcome on repeat without calling Spotify again', async () => {
      const preview = await generate();
      const first = await save(preview.previewId).expect(200);

      const second = await save(preview.previewId, 'user-1', {
        name: 'Another name',
      }).expect(200);

      expect(bodyOf(second).destination).toEqual(bodyOf(first).destination);
      expect(world.provider.createPlaylist).toHaveBeenCalledTimes(1);
      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(1);
    });

    it('answers unknown and foreign previews with the same 404 and no side effects', async () => {
      const preview = await generate();

      const unknown = await save('Y'.repeat(22)).expect(404);
      const foreign = await save(preview.previewId, 'user-2').expect(404);
      const malformed = await save('short').expect(404);

      expect(foreign.body).toEqual(unknown.body);
      expect(malformed.body).toEqual(unknown.body);
      expect(world.provider.createPlaylist).not.toHaveBeenCalled();
    });

    it('lets only one of many concurrent saves reach Spotify', async () => {
      const preview = await generate();
      let finishCreatingPlaylist: () => void = () => undefined;
      world.provider.createPlaylist.mockImplementation(
        () =>
          new Promise((resolve) => {
            finishCreatingPlaylist = () =>
              resolve({ id: SPOTIFY.id, url: SPOTIFY.url });
          }),
      );
      const concurrentSaves = 6;
      let rejectedWhileSaving = 0;

      const responses = Array.from({ length: concurrentSaves }, () =>
        save(preview.previewId).then((res) => {
          if (res.status === 409) {
            rejectedWhileSaving += 1;
          }
          return res;
        }),
      );
      await waitUntil(
        () => rejectedWhileSaving === concurrentSaves - 1,
        'every save but one to be rejected while the playlist is being created',
      );
      finishCreatingPlaylist();
      const settled = await Promise.all(responses);

      expect(world.provider.createPlaylist).toHaveBeenCalledTimes(1);
      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(1);
      const statuses = settled.map((res) => res.status).sort();
      expect(statuses.filter((status) => status === 200)).toHaveLength(1);
      for (const res of settled.filter((r) => r.status === 409)) {
        expect(res.body).toMatchObject({ code: 'PREVIEW_SAVE_IN_PROGRESS' });
      }
      const final = await get(`/api/previews/${preview.previewId}`).expect(200);
      expect(bodyOf(final).destination?.status).toBe('published');
    });

    it('allows a retry after a confirmed Spotify rejection', async () => {
      const preview = await generate();
      world.provider.createPlaylist.mockRejectedValueOnce(
        new SpotifyProviderError('SPOTIFY_REQUEST_REJECTED', {
          operation: 'createPlaylist',
          category: 'rejected',
          status: 400,
        }),
      );

      const rejected = await save(preview.previewId).expect(502);
      expect(bodyOf(rejected).code).toBe('SPOTIFY_REQUEST_REJECTED');
      const state = await get(`/api/previews/${preview.previewId}`).expect(200);
      expect(bodyOf(state).destination).toBeNull();

      const retried = await save(preview.previewId).expect(200);

      expect(bodyOf(retried).destination?.status).toBe('published');
      expect(world.provider.createPlaylist).toHaveBeenCalledTimes(2);
    });

    it('records an ambiguous create as incomplete and never retries it', async () => {
      const preview = await generate();
      world.provider.createPlaylist.mockRejectedValueOnce(
        new ProviderOutcomeUnknownError('createPlaylist'),
      );

      const first = await save(preview.previewId).expect(200);
      const second = await save(preview.previewId).expect(200);

      expect(bodyOf(first).destination).toEqual({
        status: 'publish_incomplete',
        spotifyUrl: null,
        reason: 'outcome_unknown',
      });
      expect(bodyOf(second).destination).toEqual(bodyOf(first).destination);
      expect(world.provider.createPlaylist).toHaveBeenCalledTimes(1);
      expect(world.usageStats.recordCreation).toHaveBeenCalledTimes(1);
    });

    it('reports an incomplete publication with its link after tracks fail', async () => {
      const preview = await generate();
      world.provider.addTracksToPlaylist.mockRejectedValueOnce(
        new ProviderOutcomeUnknownError('addTracksToPlaylist'),
      );

      const res = await save(preview.previewId).expect(200);

      expect(bodyOf(res).destination).toEqual({
        status: 'publish_incomplete',
        spotifyUrl: SPOTIFY.url,
        reason: 'tracks_incomplete',
      });
    });

    it('fails with 503 and calls nothing when the store is unavailable in production', async () => {
      const live = await generate();
      await app.close();
      world = createWorld({
        repository: memoryPreviewRepository('fail-closed'),
      });
      app = await createApp(world);

      const res = await save(live.previewId).expect(503);

      expect(bodyOf(res).code).toBe('SERVICE_UNAVAILABLE');
      expect(world.provider.createPlaylist).not.toHaveBeenCalled();
    });
  });

  describe('publish quota', () => {
    it('charges only new attempts: the 13th is limited while reads and reused outcomes stay free', async () => {
      const previews: SpotifyPreviewDto[] = [];
      for (let i = 0; i < 13; i += 1) {
        previews.push(await generate());
      }

      for (const preview of previews.slice(0, 12)) {
        await save(preview.previewId).expect(200);
      }
      for (let i = 0; i < 5; i += 1) {
        await save(previews[0].previewId).expect(200);
        await get(`/api/previews/${previews[0].previewId}`).expect(200);
      }
      const limited = await save(previews[12].previewId).expect(429);

      expect(limited.body).toMatchObject({ code: 'RATE_LIMITED' });
      expect(limited.headers['retry-after']).toBeDefined();
      expect(world.provider.createPlaylist).toHaveBeenCalledTimes(12);
      const state = await get(`/api/previews/${previews[12].previewId}`).expect(
        200,
      );
      expect(bodyOf(state).destination).toBeNull();
    });

    it('keys the quota per authenticated user', async () => {
      const mine: SpotifyPreviewDto[] = [];
      for (let i = 0; i < 13; i += 1) {
        mine.push(await generate());
      }
      for (const preview of mine.slice(0, 12)) {
        await save(preview.previewId).expect(200);
      }
      await save(mine[12].previewId).expect(429);

      const other = await generate('user-2');
      await save(other.previewId, 'user-2').expect(200);
    });
  });
});
