import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import {
  currentCancellationSignal,
  withinGenerationDeadline,
} from '@/application/services/generation-cancellation';
import { GenerationDeadlineExceededError } from '@/domain/errors/generation-deadline-exceeded.error';
import { waitUntil } from '@/wait-until.testing';
import { fakeClock } from './lastfm-budget.testing';
import { MemoryLastFmBudgetStore } from './lastfm-budget.memory-store';
import type { LastFmCache } from './lastfm-cache';
import { LastFmRequestBudget } from './lastfm-request-budget';
import type { LastFmRequestLimits } from './lastfm-request-policy';
import { LastFmClient } from './lastfm.client';

const mockCreateOutboundHttp = jest.fn((..._args: unknown[]) => ({}));

jest.mock('@/infrastructure/http/outbound-http.logging', () => ({
  createOutboundHttp: (...args: unknown[]) => mockCreateOutboundHttp(...args),
}));

const BUDGET_MS = 25;
const LIMITS: LastFmRequestLimits = {
  windowMs: 60_000,
  windowLimit: 100,
  monthLimit: 100,
  burstMs: 1000,
  burstLimit: 1,
};

function budgetWith(sleep?: (ms: number) => Promise<void>) {
  const clock = fakeClock();
  const store = new MemoryLastFmBudgetStore(() => clock.now());
  const budget = new LastFmRequestBudget(null, {
    limits: LIMITS,
    clock: sleep ? { now: () => clock.now(), sleep } : clock,
    store,
  });
  return { budget, store, clock };
}

function clientWith(
  budget: LastFmRequestBudget,
  get: jest.Mock,
  setJson = jest.fn(() => Promise.resolve()),
) {
  mockCreateOutboundHttp.mockReturnValueOnce({ get });
  return new LastFmClient(
    new ConfigService({ LASTFM_API_KEY: 'test-key' }),
    { getJson: () => Promise.resolve(null), setJson } as unknown as LastFmCache,
    budget,
  );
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

describe('Last.fm requests of a generation that exceeded its deadline', () => {
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  beforeEach(() => {
    mockCreateOutboundHttp.mockClear();
  });

  it('gives back the reservation of a request still waiting for its slot', async () => {
    const { budget } = budgetWith(() => new Promise(() => undefined));
    await budget.acquire();

    const { outcome } = runWithinDeadline(() => budget.acquire());

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
    await expect(budget.takeUsage()).resolves.toMatchObject({
      requests: 1,
      windowRequests: 1,
      monthRequests: 1,
    });
  });

  it('holds the run for lookups already sent and does not retry their failure', async () => {
    let fail!: (error: Error) => void;
    const get = jest.fn(
      () =>
        new Promise((_, reject) => {
          fail = reject;
        }),
    );
    const { budget } = budgetWith(() => new Promise(() => undefined));
    const transientFailure = jest.spyOn(budget, 'transientFailure');
    const client = clientWith(budget, get);
    const { state, outcome } = runWithinDeadline(() =>
      Promise.all([
        client.getTopArtistsForTag('rock'),
        client.getTopArtistsForTag('jazz'),
      ]),
    );
    await waitUntil(() => get.mock.calls.length === 1, 'the first lookup');
    await waitUntil(() => state.latched, 'the deadline');
    await new Promise((resolve) => setImmediate(resolve));

    expect(state.settled).toBe(false);
    fail(new AxiosError('reset', 'ECONNRESET'));

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
    expect(get).toHaveBeenCalledTimes(1);
    expect(transientFailure).toHaveBeenCalledTimes(1);
  });
});
