import axios, { type AxiosError, type AxiosInstance } from 'axios';
import { runCancellable } from '@/application/services/generation-cancellation';
import { GenerationCancelledError } from '@/domain/errors/generation-cancelled.error';
import type { SpotifyTokenService } from '@/infrastructure/auth/spotify-token.service';
import { SpotifyApiClient } from './spotify-api.client';
import {
  __resetSpotifyRateLimitForTests,
  __setSpotifyPacingClockForTests,
  attachSpotifyRateLimit,
  getSpotifyQuotaReason,
  getSpotifyQuotaRetryAfterSeconds,
  isSpotifyQuotaBlocked,
  readSpotifyRetryAfterSeconds,
  readSpotifyWait,
  type SpotifyPacingClock,
  type SpotifyWait,
} from './spotify-rate-limit';

describe('spotify-rate-limit fail-fast', () => {
  beforeEach(() => {
    __resetSpotifyRateLimitForTests();
  });

  it('blocks subsequent requests for the full Retry-After window', async () => {
    const api = axios.create({ baseURL: 'https://example.test' });
    attachSpotifyRateLimit(api);

    // Simulate a 429 response through the interceptor by invoking the
    // response error handler via a rejected adapter-style call.
    api.defaults.adapter = async (config) => {
      if (isSpotifyQuotaBlocked()) {
        throw Object.assign(new Error('should not probe'), { config });
      }
      const error = new axios.AxiosError(
        'Too many requests',
        'ERR_BAD_RESPONSE',
        config,
        undefined,
        {
          status: 429,
          statusText: 'Too Many Requests',
          data: { error: { reason: 'QUOTA_EXCEEDED', message: 'quota' } },
          headers: { 'retry-after': '120' },
          config,
        },
      );
      return Promise.reject(error);
    };

    await expect(api.get('/v1/search')).rejects.toBeTruthy();
    expect(isSpotifyQuotaBlocked()).toBe(true);
    expect(getSpotifyQuotaRetryAfterSeconds()).toBeGreaterThan(100);

    // Second call must fail fast without hitting the adapter probe path.
    let adapterHits = 0;
    api.defaults.adapter = (config) => {
      adapterHits += 1;
      return Promise.resolve({
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      });
    };

    await expect(api.get('/v1/search')).rejects.toMatchObject({
      response: { status: 429 },
    });
    expect(adapterHits).toBe(0);
  });
});

describe('spotify-rate-limit cooldown window', () => {
  type Reply = {
    status: number;
    headers?: Record<string, string>;
    reason?: string;
  };

  let api: AxiosInstance;
  let replies: Reply[];
  let sentAt: number[];
  let latencyMs: number;
  let startedAt: number;

  beforeEach(() => {
    jest.useFakeTimers();
    __resetSpotifyRateLimitForTests();
    replies = [];
    sentAt = [];
    latencyMs = 0;
    startedAt = Date.now();
    api = axios.create({
      baseURL: 'https://example.test',
      adapter: async (config) => {
        sentAt.push(Date.now() - startedAt);
        const reply = replies.shift() ?? { status: 200 };
        if (latencyMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, latencyMs));
        }
        const response = {
          status: reply.status,
          statusText: String(reply.status),
          headers: reply.headers ?? {},
          data: reply.reason ? { error: { reason: reply.reason } } : {},
          config,
        };
        if (reply.status >= 400) {
          throw new axios.AxiosError(
            'request failed',
            'ERR_BAD_RESPONSE',
            config,
            undefined,
            response,
          );
        }
        return response;
      },
    });
    attachSpotifyRateLimit(api);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  type Outcome = number | { wait: SpotifyWait };

  function send(): Promise<Outcome> {
    return api.get('/search').then(
      (response) => response.status,
      (error: AxiosError) => ({ wait: readSpotifyWait(error) }),
    );
  }

  async function requestAt(elapsedMs: number): Promise<Outcome> {
    await jest.advanceTimersByTimeAsync(startedAt + elapsedMs - Date.now());
    const outcome = send();
    await jest.advanceTimersByTimeAsync(0);
    return outcome;
  }

  function rateLimited(retryAfterSeconds?: number): Reply {
    return {
      status: 429,
      headers:
        retryAfterSeconds === undefined
          ? {}
          : { 'retry-after': String(retryAfterSeconds) },
    };
  }

  it('lifts the block exactly when a short Retry-After expires', async () => {
    replies.push(rateLimited(5));
    await requestAt(0);

    await expect(requestAt(4_999)).resolves.toEqual({
      wait: { seconds: 1, source: 'spotify' },
    });
    expect(sentAt).toEqual([0]);

    await expect(requestAt(5_000)).resolves.toBe(200);
    expect(sentAt).toEqual([0, 5_000]);
  });

  it('does not move the deadline when a local request is rejected', async () => {
    replies.push(rateLimited(5));
    await requestAt(0);

    await expect(requestAt(100)).resolves.toEqual({
      wait: { seconds: 5, source: 'spotify' },
    });
    await expect(requestAt(3_100)).resolves.toEqual({
      wait: { seconds: 2, source: 'spotify' },
    });
    expect(getSpotifyQuotaRetryAfterSeconds()).toBe(2);
    expect(sentAt).toEqual([0]);
  });

  it.each([250, 1_000, 7_000, 12_000])(
    'recovers under continuous traffic, one request every %i ms',
    async (everyMs) => {
      replies.push(rateLimited(5));
      await requestAt(0);

      let at = everyMs;
      let outcome = await requestAt(at);
      while (outcome !== 200 && at < 120_000) {
        at += everyMs;
        outcome = await requestAt(at);
      }

      expect(at).toBe(Math.ceil(5_000 / everyMs) * everyMs);
      expect(sentAt).toEqual([0, at]);
    },
  );

  it('sends nothing during a long Retry-After, however much traffic arrives', async () => {
    replies.push(rateLimited(120));
    await requestAt(0);

    for (let at = 500; at < 120_000; at += 500) {
      await requestAt(at);
    }
    expect(sentAt).toEqual([0]);

    await expect(requestAt(120_000)).resolves.toBe(200);
  });

  it('keeps the default wait and its source when Spotify sends no Retry-After', async () => {
    replies.push(rateLimited());
    await requestAt(0);

    for (let at = 1_000; at < 20_000; at += 1_000) {
      await expect(requestAt(at)).resolves.toEqual({
        wait: { seconds: (20_000 - at) / 1000, source: 'melofuse' },
      });
    }
    expect(sentAt).toEqual([0]);

    await expect(requestAt(20_000)).resolves.toBe(200);
  });

  it('keeps the reason Spotify gave while rejecting locally', async () => {
    replies.push({ ...rateLimited(30), reason: 'QUOTA_EXCEEDED' });
    await requestAt(0);

    await requestAt(10_000);
    expect(getSpotifyQuotaReason()).toBe('QUOTA_EXCEEDED');
  });

  it('starts a new window from a new Spotify 429 after recovering', async () => {
    replies.push(rateLimited(5), rateLimited(9));
    await requestAt(0);
    await requestAt(5_000);

    await expect(requestAt(13_999)).resolves.toEqual({
      wait: { seconds: 1, source: 'spotify' },
    });
    await expect(requestAt(14_000)).resolves.toBe(200);
    expect(sentAt).toEqual([0, 5_000, 14_000]);
  });

  it.each([1, 5])(
    'rejects a request that was queued behind a 429 with Retry-After %i',
    async (retryAfterSeconds) => {
      latencyMs = 200;
      replies.push(rateLimited(retryAfterSeconds));

      const first = send();
      await jest.advanceTimersByTimeAsync(50);
      const queued = send();
      await jest.advanceTimersByTimeAsync(5_000);

      await first;
      await expect(queued).resolves.toEqual({
        wait: { seconds: retryAfterSeconds, source: 'spotify' },
      });
      expect(sentAt).toEqual([0]);
    },
  );

  it('keeps the 400 ms gap between consecutive requests', async () => {
    const all = Promise.all([send(), send(), send()]);
    await jest.advanceTimersByTimeAsync(5_000);

    await expect(all).resolves.toEqual([200, 200, 200]);
    expect(sentAt).toEqual([0, 400, 800]);
  });
});

describe('spotify catalog pacing modes', () => {
  type Reply = { status: number; headers?: Record<string, string> };

  let replies: Reply[];
  let sentAt: number[];
  let inFlight: number;
  let peakInFlight: number;
  let latencyMs: number;
  let startedAt: number;

  beforeEach(() => {
    jest.useFakeTimers();
    __resetSpotifyRateLimitForTests();
    replies = [];
    sentAt = [];
    inFlight = 0;
    peakInFlight = 0;
    latencyMs = 0;
    startedAt = Date.now();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function pacedApi(pacing?: 'response-to-start' | 'start-to-start') {
    const api = axios.create({
      baseURL: 'https://example.test',
      adapter: async (config) => {
        sentAt.push(Date.now() - startedAt);
        inFlight += 1;
        peakInFlight = Math.max(peakInFlight, inFlight);
        const reply = replies.shift() ?? { status: 200 };
        try {
          if (latencyMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, latencyMs));
          }
          const response = {
            status: reply.status,
            statusText: String(reply.status),
            headers: reply.headers ?? {},
            data: {},
            config,
          };
          if (reply.status >= 400) {
            throw new axios.AxiosError(
              'request failed',
              'ERR_BAD_RESPONSE',
              config,
              undefined,
              response,
            );
          }
          return response;
        } finally {
          inFlight -= 1;
        }
      },
    });
    attachSpotifyRateLimit(api, undefined, pacing);
    return api;
  }

  async function sendAll(
    api: AxiosInstance,
    count: number,
  ): Promise<Array<number | { status: number }>> {
    const pending = Array.from({ length: count }, () =>
      api.get('/search').then(
        (response) => response.status,
        (error: AxiosError) => ({ status: error.response?.status ?? 0 }),
      ),
    );
    await jest.advanceTimersByTimeAsync(10_000);
    return Promise.all(pending);
  }

  it('keeps response-to-start as the default when pacing is omitted', async () => {
    latencyMs = 100;
    const api = pacedApi();

    await expect(sendAll(api, 3)).resolves.toEqual([200, 200, 200]);
    expect(sentAt).toEqual([0, 500, 1_000]);
    expect(peakInFlight).toBe(1);
  });

  it('spaces start-to-start by 400 ms when responses are faster than the gap', async () => {
    latencyMs = 100;
    const api = pacedApi('start-to-start');

    await expect(sendAll(api, 3)).resolves.toEqual([200, 200, 200]);
    expect(sentAt).toEqual([0, 400, 800]);
    expect(peakInFlight).toBe(1);
  });

  it('lets a slow response dominate start-to-start spacing', async () => {
    latencyMs = 600;
    const api = pacedApi('start-to-start');

    await expect(sendAll(api, 3)).resolves.toEqual([200, 200, 200]);
    expect(sentAt).toEqual([0, 600, 1_200]);
    expect(peakInFlight).toBe(1);
  });

  it('keeps response-to-start waiting 400 ms after a slow response', async () => {
    latencyMs = 600;
    const api = pacedApi('response-to-start');

    await expect(sendAll(api, 3)).resolves.toEqual([200, 200, 200]);
    expect(sentAt).toEqual([0, 1_000, 2_000]);
    expect(peakInFlight).toBe(1);
  });

  it('still spaces start-to-start after a non-429 error', async () => {
    latencyMs = 50;
    replies.push({ status: 500 });
    const api = pacedApi('start-to-start');

    await expect(sendAll(api, 2)).resolves.toEqual([{ status: 500 }, 200]);
    expect(sentAt).toEqual([0, 400]);
  });

  it('still spaces response-to-start after a non-429 error', async () => {
    latencyMs = 50;
    replies.push({ status: 500 });
    const api = pacedApi('response-to-start');

    await expect(sendAll(api, 2)).resolves.toEqual([{ status: 500 }, 200]);
    expect(sentAt).toEqual([0, 450]);
  });

  it('honours Retry-After and fail-fast on start-to-start', async () => {
    replies.push({ status: 429, headers: { 'retry-after': '5' } });
    const api = pacedApi('start-to-start');
    const first = api.get('/search').then(
      (response) => response.status,
      (error: AxiosError) => ({ wait: readSpotifyWait(error) }),
    );
    await jest.advanceTimersByTimeAsync(0);
    await expect(first).resolves.toEqual({
      wait: { seconds: 5, source: 'spotify' },
    });

    const blocked = api.get('/search').then(
      (response) => response.status,
      (error: AxiosError) => ({ wait: readSpotifyWait(error) }),
    );
    await jest.advanceTimersByTimeAsync(0);
    await expect(blocked).resolves.toEqual({
      wait: { seconds: 5, source: 'spotify' },
    });
    expect(sentAt).toEqual([0]);
    expect(isSpotifyQuotaBlocked()).toBe(true);
  });
});

describe('spotify catalog pacing clock', () => {
  type FakeClock = SpotifyPacingClock & {
    advance: (ms: number) => void;
    pendingSleeps: () => number;
    releaseSleeps: () => void;
    holdSleeps: () => void;
  };

  function createFakeClock(options?: {
    prematureWakes?: number;
    lateByMs?: number;
  }): FakeClock {
    let now = 0;
    let prematureWakes = options?.prematureWakes ?? 0;
    const lateByMs = options?.lateByMs ?? 0;
    let held = false;
    const waiters: Array<() => void> = [];

    return {
      now: () => now,
      advance: (ms) => {
        now += ms;
      },
      pendingSleeps: () => waiters.length,
      holdSleeps: () => {
        held = true;
      },
      releaseSleeps: () => {
        held = false;
        const pending = waiters.splice(0);
        for (const resume of pending) {
          resume();
        }
      },
      sleep: (ms) =>
        new Promise((resolve) => {
          const finish = () => {
            if (prematureWakes > 0) {
              prematureWakes -= 1;
              resolve();
              return;
            }
            now += ms + lateByMs;
            resolve();
          };
          if (held) {
            waiters.push(finish);
            return;
          }
          finish();
        }),
    };
  }

  function pacedApi(
    pacing: 'response-to-start' | 'start-to-start' | undefined,
    clock: FakeClock,
    options?: {
      latencyMs?: number;
      replies?: Array<{ status: number; headers?: Record<string, string> }>;
      holdFirst?: Promise<void>;
    },
  ) {
    const starts: number[] = [];
    const ends: number[] = [];
    let inFlight = 0;
    let peakInFlight = 0;
    const replies = [...(options?.replies ?? [])];
    let dispatched = 0;
    const api = axios.create({
      baseURL: 'https://example.test',
      adapter: async (config) => {
        dispatched += 1;
        starts.push(clock.now());
        inFlight += 1;
        peakInFlight = Math.max(peakInFlight, inFlight);
        try {
          if (options?.holdFirst && dispatched === 1) {
            await options.holdFirst;
          }
          if ((options?.latencyMs ?? 0) > 0) {
            clock.advance(options?.latencyMs ?? 0);
          }
          const reply = replies.shift() ?? { status: 200 };
          const response = {
            status: reply.status,
            statusText: String(reply.status),
            headers: reply.headers ?? {},
            data: {},
            config,
          };
          if (reply.status >= 400) {
            throw new axios.AxiosError(
              'request failed',
              'ERR_BAD_RESPONSE',
              config,
              undefined,
              response,
            );
          }
          return response;
        } finally {
          inFlight -= 1;
          ends.push(clock.now());
        }
      },
    });
    attachSpotifyRateLimit(api, undefined, pacing);
    return {
      api,
      starts,
      ends,
      peak: () => peakInFlight,
    };
  }

  function gaps(starts: number[]): number[] {
    return starts.slice(1).map((start, index) => start - starts[index]);
  }

  async function waitFor(predicate: () => boolean): Promise<void> {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      if (predicate()) {
        return;
      }
      await new Promise((resolve) => setImmediate(resolve));
    }
    throw new Error('condition not reached');
  }

  beforeEach(() => {
    __resetSpotifyRateLimitForTests();
  });

  afterEach(() => {
    __resetSpotifyRateLimitForTests();
    jest.restoreAllMocks();
  });

  it.each([
    ['response-to-start', 250, [0, 650, 1_300]],
    ['response-to-start', 400, [0, 800, 1_600]],
    ['response-to-start', 600, [0, 1_000, 2_000]],
    ['start-to-start', 250, [0, 400, 800]],
    ['start-to-start', 400, [0, 400, 800]],
    ['start-to-start', 600, [0, 600, 1_200]],
  ] as const)(
    'spaces %s with %i ms latency',
    async (pacing, latencyMs, expected) => {
      const clock = createFakeClock();
      __setSpotifyPacingClockForTests(clock);
      const paced = pacedApi(pacing, clock, { latencyMs });

      await Promise.all([
        paced.api.get('/a'),
        paced.api.get('/b'),
        paced.api.get('/c'),
      ]);

      expect(paced.starts).toEqual([...expected]);
      expect(gaps(paced.starts).every((gap) => gap >= 400)).toBe(true);
      expect(paced.peak()).toBe(1);
    },
  );

  it.each(['response-to-start', 'start-to-start'] as const)(
    'revalidates %s after a timer that fires before the deadline',
    async (pacing) => {
      const clock = createFakeClock({ prematureWakes: 1 });
      __setSpotifyPacingClockForTests(clock);
      const paced = pacedApi(pacing, clock);

      await Promise.all([paced.api.get('/a'), paced.api.get('/b')]);

      expect(paced.starts).toEqual([0, 400]);
      expect(paced.starts[1] - paced.starts[0]).toBeGreaterThanOrEqual(400);
    },
  );

  it.each(['response-to-start', 'start-to-start'] as const)(
    'admits %s only after a late timer still clears the deadline',
    async (pacing) => {
      const clock = createFakeClock({ lateByMs: 17.25 });
      __setSpotifyPacingClockForTests(clock);
      const paced = pacedApi(pacing, clock);

      await Promise.all([paced.api.get('/a'), paced.api.get('/b')]);

      expect(paced.starts[1] - paced.starts[0]).toBe(417.25);
    },
  );

  it.each(['response-to-start', 'start-to-start'] as const)(
    'keeps waiting through repeated premature %s wakeups',
    async (pacing) => {
      const clock = createFakeClock({ prematureWakes: 4 });
      __setSpotifyPacingClockForTests(clock);
      const paced = pacedApi(pacing, clock);

      await Promise.all([paced.api.get('/a'), paced.api.get('/b')]);

      expect(paced.starts).toEqual([0, 400]);
    },
  );

  it.each(['response-to-start', 'start-to-start'] as const)(
    'ignores wall-clock jumps while pacing %s',
    async (pacing) => {
      const clock = createFakeClock();
      __setSpotifyPacingClockForTests(clock);
      let wall = 1_700_000_000_000;
      jest.spyOn(Date, 'now').mockImplementation(() => wall);
      const paced = pacedApi(pacing, clock);
      const originalSleep = clock.sleep.bind(clock);
      clock.sleep = async (ms) => {
        wall += 60_000;
        await originalSleep(ms);
        wall -= 120_000;
      };

      await Promise.all([
        paced.api.get('/a'),
        paced.api.get('/b'),
        paced.api.get('/c'),
      ]);

      expect(paced.starts).toEqual([0, 400, 800]);
    },
  );

  it.each(['response-to-start', 'start-to-start'] as const)(
    'keeps a long %s sequence on the 400 ms grid',
    async (pacing) => {
      const clock = createFakeClock();
      __setSpotifyPacingClockForTests(clock);
      const paced = pacedApi(pacing, clock);
      const count = 24;

      await Promise.all(
        Array.from({ length: count }, (_, index) =>
          paced.api.get(`/n${index}`),
        ),
      );

      expect(paced.starts).toEqual(
        Array.from({ length: count }, (_, index) => index * 400),
      );
      expect(paced.starts[count - 1]).toBe((count - 1) * 400);
    },
  );

  it('serializes concurrent generations on one start-to-start gate', async () => {
    const clock = createFakeClock();
    __setSpotifyPacingClockForTests(clock);
    const paced = pacedApi('start-to-start', clock, { latencyMs: 40 });

    await Promise.all([
      paced.api.get('/gen-a-1'),
      paced.api.get('/gen-b-1'),
      paced.api.get('/gen-a-2'),
      paced.api.get('/gen-b-2'),
    ]);

    expect(paced.starts).toEqual([0, 400, 800, 1_200]);
    expect(paced.peak()).toBe(1);
  });

  it.each(['response-to-start', 'start-to-start'] as const)(
    'cancels a %s request while it waits for the deadline',
    async (pacing) => {
      const clock = createFakeClock();
      clock.holdSleeps();
      __setSpotifyPacingClockForTests(clock);
      const paced = pacedApi(pacing, clock);
      await paced.api.get('/first');

      const controller = new AbortController();
      const waiting = runCancellable(controller.signal, () =>
        paced.api.get('/waiting'),
      );
      await waitFor(() => clock.pendingSleeps() === 1);

      controller.abort();
      await expect(waiting).rejects.toThrow(GenerationCancelledError);
      expect(paced.starts).toEqual([0]);

      clock.releaseSleeps();
      await paced.api.get('/after');
      expect(paced.starts).toEqual([0, 400]);
    },
  );

  it.each(['response-to-start', 'start-to-start'] as const)(
    'drops a queued %s request after cancellation and keeps the in-flight slot',
    async (pacing) => {
      const clock = createFakeClock();
      __setSpotifyPacingClockForTests(clock);
      let releaseFirst!: () => void;
      const holdFirst = new Promise<void>((resolve) => {
        releaseFirst = resolve;
      });
      const paced = pacedApi(pacing, clock, { holdFirst });

      const first = paced.api.get('/first');
      await waitFor(() => paced.starts.length === 1);
      const controller = new AbortController();
      const queued = runCancellable(controller.signal, () =>
        paced.api.get('/queued'),
      );
      await waitFor(() => paced.starts.length === 1);
      controller.abort();
      await expect(queued).rejects.toThrow(GenerationCancelledError);
      expect(paced.starts).toEqual([0]);

      releaseFirst();
      await first;
      await paced.api.get('/after');
      expect(paced.starts).toHaveLength(2);
      expect(paced.starts[1] - paced.starts[0]).toBeGreaterThanOrEqual(400);
    },
  );

  it.each(['response-to-start', 'start-to-start'] as const)(
    'honours cooldown after a %s 429 without dispatching again',
    async (pacing) => {
      const clock = createFakeClock();
      __setSpotifyPacingClockForTests(clock);
      const paced = pacedApi(pacing, clock, {
        replies: [{ status: 429, headers: { 'retry-after': '5' } }],
      });

      await expect(paced.api.get('/limited')).rejects.toMatchObject({
        response: { status: 429 },
      });
      await expect(paced.api.get('/blocked')).rejects.toMatchObject({
        response: { status: 429 },
      });
      expect(paced.starts).toEqual([0]);
      expect(isSpotifyQuotaBlocked()).toBe(true);
    },
  );

  it('retries a transient read through the same response-to-start gate', async () => {
    const clock = createFakeClock();
    __setSpotifyPacingClockForTests(clock);
    const starts: number[] = [];
    let calls = 0;
    const client = new SpotifyApiClient({} as SpotifyTokenService, {
      pacing: 'response-to-start',
      random: () => 0,
      sleep: () => Promise.resolve(),
      adapter: (config) => {
        starts.push(clock.now());
        calls += 1;
        if (calls === 1) {
          return Promise.reject(
            new axios.AxiosError(
              'upstream',
              'ERR_BAD_RESPONSE',
              config,
              undefined,
              {
                status: 502,
                statusText: 'Bad Gateway',
                headers: {},
                data: {},
                config,
              },
            ),
          );
        }
        return Promise.resolve({
          status: 200,
          statusText: 'OK',
          headers: {},
          data: { ok: true },
          config,
        });
      },
    });

    await expect(
      client.request('searchArtists', 'token', {
        method: 'GET',
        url: '/search',
      }),
    ).resolves.toEqual({ ok: true });
    expect(starts).toEqual([0, 400]);
  });

  it('keeps HTTP-date Retry-After on wall-clock time', () => {
    const clock = createFakeClock();
    clock.advance(50_000);
    __setSpotifyPacingClockForTests(clock);
    jest
      .spyOn(Date, 'now')
      .mockReturnValue(Date.parse('Wed, 21 Oct 2026 07:28:00 GMT'));
    const error = new axios.AxiosError(
      'limited',
      'ERR_BAD_RESPONSE',
      undefined,
      undefined,
      {
        status: 429,
        statusText: 'Too Many Requests',
        headers: { 'retry-after': 'Wed, 21 Oct 2026 07:28:05 GMT' },
        data: {},
        config: { headers: new axios.AxiosHeaders() },
      },
    );

    expect(readSpotifyRetryAfterSeconds(error)).toBe(5);
  });
});
