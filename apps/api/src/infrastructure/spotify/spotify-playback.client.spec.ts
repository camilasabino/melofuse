import { Logger } from '@nestjs/common';
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
} from 'axios';
import { SpotifyQuotaStopError } from '@/domain/errors/spotify-quota-stop.error';
import type { SpotifyTokenService } from '@/infrastructure/auth/spotify-token.service';
import { SpotifyApiClient } from './spotify-api.client';
import { SpotifyPlaybackClient } from './spotify-playback.client';
import {
  __resetSpotifyRateLimitForTests,
  __setSpotifyPacingClockForTests,
} from './spotify-rate-limit';

type Reply = {
  status: number;
  data?: unknown;
  headers?: Record<string, string>;
};

const uris = ['spotify:track:track-1'];

function spotifyDevice(overrides: Record<string, unknown> = {}) {
  return {
    id: 'mac',
    name: 'Mac',
    type: 'Computer',
    is_active: false,
    is_restricted: false,
    ...overrides,
  };
}

function devicesReply(...devices: unknown[]): Reply {
  return { status: 200, data: { devices } };
}

function playbackFor(...replies: Reply[]) {
  const calls: Array<{ method: string; url: string; deviceId?: string }> = [];
  const adapter: AxiosAdapter = (config) => {
    const params = config.params as { device_id?: string } | undefined;
    calls.push({
      method: (config.method ?? 'get').toUpperCase(),
      url: config.url ?? '',
      ...(params?.device_id ? { deviceId: params.device_id } : {}),
    });
    const reply = replies[Math.min(calls.length, replies.length) - 1];
    const response: AxiosResponse = {
      data: reply.data ?? {},
      status: reply.status,
      statusText: String(reply.status),
      headers: AxiosHeaders.from(reply.headers ?? {}),
      config,
    };
    return reply.status < 400
      ? Promise.resolve(response)
      : Promise.reject(
          new AxiosError(
            'Request failed',
            'ERR_BAD_REQUEST',
            config,
            undefined,
            response,
          ),
        );
  };
  const api = new SpotifyApiClient(
    {
      getValidAccessToken: () => Promise.resolve('user-token'),
    } as unknown as SpotifyTokenService,
    { adapter, sleep: () => Promise.resolve() },
  );
  return { playback: new SpotifyPlaybackClient('user-1', api), calls };
}

async function failureOf(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    return error as SpotifyQuotaStopError;
  }
  throw new Error('Expected a failure');
}

describe('SpotifyPlaybackClient', () => {
  beforeEach(() => {
    __resetSpotifyRateLimitForTests();
    let now = 0;
    __setSpotifyPacingClockForTests({
      now: () => now,
      sleep: (ms) => {
        now += ms;
        return Promise.resolve();
      },
    });
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    __resetSpotifyRateLimitForTests();
  });

  it('reports which devices are restricted and drops the ones without an id', async () => {
    const { playback } = playbackFor(
      devicesReply(
        spotifyDevice({ is_active: true }),
        spotifyDevice({ id: 'tv', name: 'TV', is_restricted: true }),
        spotifyDevice({ id: 'car', name: 'Car', is_restricted: undefined }),
        spotifyDevice({ id: null, name: 'Nameless', is_restricted: true }),
      ),
    );

    const devices = await playback.listPlaybackDevices();

    expect(devices.map(({ id, isRestricted }) => [id, isRestricted])).toEqual([
      ['mac', false],
      ['tv', true],
      ['car', false],
    ]);
  });

  it('never picks a restricted device when the request names none', async () => {
    const { playback, calls } = playbackFor(
      devicesReply(
        spotifyDevice({ id: 'tv', is_active: true, is_restricted: true }),
        spotifyDevice(),
      ),
      { status: 204 },
    );

    await playback.startPlayback({ uris });

    expect(calls.at(-1)).toEqual({
      method: 'PUT',
      url: '/me/player/play',
      deviceId: 'mac',
    });
  });

  it('sends no command when every device is restricted', async () => {
    const { playback, calls } = playbackFor(
      devicesReply(spotifyDevice({ is_restricted: true })),
    );

    const failure = await failureOf(() => playback.startPlayback({ uris }));

    expect(failure.code).toBe('PLAYBACK_RESTRICTED');
    expect(calls).toHaveLength(1);
  });

  it('reports the wait Spotify asked for and then fails fast during the cooldown', async () => {
    const { playback, calls } = playbackFor({
      status: 429,
      headers: { 'retry-after': '30' },
    });
    const play = () => playback.startPlayback({ uris, deviceId: 'mac' });

    const limited = await failureOf(play);
    const coolingDown = await failureOf(play);

    for (const failure of [limited, coolingDown]) {
      expect(failure.code).toBe('SPOTIFY_RATE_LIMITED');
      expect(failure.details).toMatchObject({ retryAfterSource: 'spotify' });
      expect(failure.details?.retryAfterSeconds).toBeGreaterThan(0);
    }
    expect([limited.causeType, coolingDown.causeType]).toEqual([
      'rate_limit',
      'cooldown',
    ]);
    expect(calls).toHaveLength(1);
  });

  it('keeps the rate limit when the device list is what Spotify refuses', async () => {
    const { playback } = playbackFor({ status: 429 });

    const listed = await failureOf(() => playback.listPlaybackDevices());

    expect(listed.code).toBe('SPOTIFY_RATE_LIMITED');
    expect(listed.details).toMatchObject({ retryAfterSource: 'melofuse' });
  });

  it('maps a failed device lookup before sending any command', async () => {
    const { playback, calls } = playbackFor({ status: 401 });

    const failure = await failureOf(() => playback.startPlayback({ uris }));

    expect(failure.code).toBe('PLAYBACK_UNAUTHORIZED');
    expect(calls).toHaveLength(1);
  });
});
