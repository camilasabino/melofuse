import { Logger } from '@nestjs/common';
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  currentCancellationSignal,
  withinGenerationDeadline,
} from '@/application/services/generation-cancellation';
import { GenerationDeadlineExceededError } from '@/domain/errors/generation-deadline-exceeded.error';
import type { SpotifyTokenService } from '@/infrastructure/auth/spotify-token.service';
import { waitUntil } from '@/wait-until.testing';
import { SpotifyApiClient } from './spotify-api.client';
import { createFakeSpotifyCatalog } from './spotify-catalog.fake.testing';
import {
  __resetSpotifyRateLimitForTests,
  isSpotifyQuotaBlocked,
} from './spotify-rate-limit';

const BUDGET_MS = 25;

type Pending = {
  url: string;
  reply(status: number, headers?: Record<string, string>): void;
};

function heldSpotify() {
  const pending: Pending[] = [];
  const adapter: AxiosAdapter = (config: InternalAxiosRequestConfig) =>
    new Promise((resolve, reject) => {
      pending.push({
        url: config.url ?? '',
        reply: (status, headers = {}) => {
          const response: AxiosResponse = {
            data: {},
            status,
            statusText: String(status),
            headers: AxiosHeaders.from(headers),
            config,
          };
          if (status < 400) {
            resolve(response);
            return;
          }
          reject(
            new AxiosError(
              'failed',
              'ERR_BAD_RESPONSE',
              config,
              undefined,
              response,
            ),
          );
        },
      });
    });
  const sleep = jest.fn(() => Promise.resolve());
  const client = new SpotifyApiClient({} as SpotifyTokenService, {
    adapter,
    sleep,
    random: () => 0,
  });
  const get = (url: string) => client.raw('token', { method: 'GET', url });

  return { pending, sleep, get };
}

function runWithinDeadline<T>(work: () => Promise<T>) {
  const state = { latched: false, settled: false };
  const outcome = withinGenerationDeadline(async () => {
    currentCancellationSignal()?.addEventListener(
      'abort',
      () => {
        state.latched = true;
      },
      { once: true },
    );
    return work();
  }, BUDGET_MS).then(
    (value) => value,
    (error: unknown) => error,
  );
  void outcome.then(() => {
    state.settled = true;
  });
  return { state, outcome };
}

describe('Spotify requests of a generation that exceeded its deadline', () => {
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  beforeEach(() => {
    __resetSpotifyRateLimitForTests();
  });

  it('gives up its turn in the queue and never sends the queued request', async () => {
    const spotify = heldSpotify();
    const { state, outcome } = runWithinDeadline(() =>
      Promise.all([spotify.get('/sent'), spotify.get('/queued')]),
    );
    await waitUntil(() => spotify.pending.length === 1, 'the first request');
    await waitUntil(() => state.latched, 'the deadline');

    spotify.pending[0].reply(200);

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
    expect(spotify.pending.map((request) => request.url)).toEqual(['/sent']);
  });

  it('does not retry a transient failure that arrives after the deadline', async () => {
    const spotify = heldSpotify();
    const { state, outcome } = runWithinDeadline(() => spotify.get('/a'));
    await waitUntil(() => spotify.pending.length === 1, 'the request');
    await waitUntil(() => state.latched, 'the deadline');

    spotify.pending[0].reply(503);

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
    expect(spotify.pending).toHaveLength(1);
    expect(spotify.sleep).not.toHaveBeenCalled();
  });

  it('still arms the cooldown for a 429 that answers a request sent before the deadline', async () => {
    const spotify = heldSpotify();
    const { state, outcome } = runWithinDeadline(() => spotify.get('/a'));
    await waitUntil(() => spotify.pending.length === 1, 'the request');
    await waitUntil(() => state.latched, 'the deadline');

    spotify.pending[0].reply(429, { 'retry-after': '30' });

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
    expect(isSpotifyQuotaBlocked()).toBe(true);
    await expect(spotify.get('/next')).rejects.toThrow();
    expect(spotify.pending).toHaveLength(1);
  });

  it('requests no token and sends nothing once expired', async () => {
    const spotify = createFakeSpotifyCatalog();
    const { outcome } = runWithinDeadline(async () => {
      const signal = currentCancellationSignal();
      await new Promise((resolve) =>
        signal?.addEventListener('abort', resolve, { once: true }),
      );
      return spotify.catalog.resolveTrack('Sade', 'Kiss of Life');
    });

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
    expect(spotify.calls).toHaveLength(0);
    expect(spotify.getAccessToken).not.toHaveBeenCalled();
    expect(spotify.cacheKeys()).toEqual([]);
  });
});
