import { Logger } from '@nestjs/common';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import { GenerationCancelledError } from '@/domain/errors/generation-cancelled.error';
import { GenerationDeadlineExceededError } from '@/domain/errors/generation-deadline-exceeded.error';
import { GenerationStoppedError } from '@/domain/errors/generation-stopped.error';
import {
  generationElapsedMs,
  holdUntilSettled,
  isGenerationCancelled,
  isGenerationStopped,
  runCancellable,
  unlessStopped,
  withinGenerationDeadline,
} from './generation-cancellation';

const BUDGET_MS = 1_000;

const flush = () => new Promise((resolve) => setImmediate(resolve));
const never = () => new Promise<never>(() => undefined);

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function stopEvents(log: jest.SpyInstance) {
  return log.mock.calls
    .map(([message]) => JSON.parse(String(message)) as Record<string, unknown>)
    .filter((entry) => entry.event === 'generation.stop');
}

describe('withinGenerationDeadline', () => {
  let log: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick'] });
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('reports the time spent from the outermost deadline', async () => {
    const elapsed = await withinGenerationDeadline(async () => {
      jest.advanceTimersByTime(300);
      return withinGenerationDeadline(() => {
        jest.advanceTimersByTime(200);
        return Promise.resolve(generationElapsedMs());
      }, BUDGET_MS);
    }, BUDGET_MS);

    expect(elapsed).toBe(500);
    expect(generationElapsedMs()).toBeUndefined();
  });

  it('returns the result and leaves no timer behind when the work ends in time', async () => {
    const result = await withinGenerationDeadline(
      () => Promise.resolve('done'),
      BUDGET_MS,
    );

    expect(result).toBe('done');
    expect(jest.getTimerCount()).toBe(0);
    expect(stopEvents(log)).toEqual([]);
  });

  it('surfaces an error that happened before the budget unchanged', async () => {
    const failure = BusinessRuleError.noTracksFound();

    await expect(
      withinGenerationDeadline(() => Promise.reject(failure), BUDGET_MS),
    ).rejects.toBe(failure);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('stops waiting at the budget with a deadline that is not a cancellation', async () => {
    let cancelled: boolean | undefined;
    let stopped: boolean | undefined;
    const run = withinGenerationDeadline(async () => {
      try {
        await unlessStopped(never());
      } finally {
        cancelled = isGenerationCancelled();
        stopped = isGenerationStopped();
      }
    }, BUDGET_MS);
    const outcome = run.catch((error: unknown) => error);

    jest.advanceTimersByTime(BUDGET_MS - 1);
    await flush();
    expect(stopped).toBeUndefined();

    jest.advanceTimersByTime(1);
    const error = await outcome;

    expect(error).toBeInstanceOf(GenerationDeadlineExceededError);
    expect(error).toBeInstanceOf(GenerationStoppedError);
    expect(error).not.toBeInstanceOf(GenerationCancelledError);
    expect((error as GenerationDeadlineExceededError).code).toBe(
      'GENERATION_DEADLINE_EXCEEDED',
    );
    expect(stopped).toBe(true);
    expect(cancelled).toBe(false);
  });

  it('does not abort a request already sent and holds the run until it settles', async () => {
    const request = deferred<string>();
    const settled = jest.fn();
    const run = withinGenerationDeadline(async () => {
      void holdUntilSettled(request.promise).catch(() => undefined);
      await unlessStopped(never());
    }, BUDGET_MS);
    void run.then(settled, settled);
    await flush();

    jest.advanceTimersByTime(BUDGET_MS);
    await flush();
    expect(settled).not.toHaveBeenCalled();

    jest.advanceTimersByTime(400);
    request.resolve('late');
    await flush();

    expect(settled).toHaveBeenCalledWith(
      expect.any(GenerationDeadlineExceededError),
    );
    expect(stopEvents(log)).toEqual([
      expect.objectContaining({ reason: 'deadline', stopToReleaseMs: 400 }),
    ]);
  });

  it('discards work that only finished after the deadline latched', async () => {
    const finish = deferred<string>();
    const run = withinGenerationDeadline(() => finish.promise, BUDGET_MS);
    const outcome = run.catch((error: unknown) => error);

    jest.advanceTimersByTime(BUDGET_MS);
    finish.resolve('complete but late');

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
  });

  it('reports the deadline for a provider error that surfaces after it latched', async () => {
    const failure = deferred();
    const run = withinGenerationDeadline(() => failure.promise, BUDGET_MS);
    const outcome = run.catch((error: unknown) => error);

    jest.advanceTimersByTime(BUDGET_MS);
    failure.reject(BusinessRuleError.noTracksFound());

    await expect(outcome).resolves.toBeInstanceOf(
      GenerationDeadlineExceededError,
    );
  });

  describe('against a user cancellation', () => {
    it('keeps a cancellation that latched first and never arms a late deadline', async () => {
      const controller = new AbortController();
      const run = runCancellable(controller.signal, () =>
        withinGenerationDeadline(async () => {
          await unlessStopped(never());
        }, BUDGET_MS),
      );
      const outcome = run.catch((error: unknown) => error);
      await flush();

      jest.advanceTimersByTime(BUDGET_MS - 1);
      controller.abort();
      const error = await outcome;
      jest.advanceTimersByTime(BUDGET_MS);

      expect(error).toBeInstanceOf(GenerationCancelledError);
      expect(error).not.toBeInstanceOf(GenerationDeadlineExceededError);
      expect(stopEvents(log)).toEqual([
        expect.objectContaining({ reason: 'cancelled' }),
      ]);
    });

    it('keeps the deadline when the user cancels afterwards', async () => {
      const controller = new AbortController();
      const request = deferred();
      let cancelledInside: boolean | undefined;
      const run = runCancellable(controller.signal, () =>
        withinGenerationDeadline(async () => {
          void holdUntilSettled(request.promise);
          try {
            await unlessStopped(never());
          } finally {
            await request.promise;
            cancelledInside = isGenerationCancelled();
          }
        }, BUDGET_MS),
      );
      const outcome = run.catch((error: unknown) => error);
      await flush();

      jest.advanceTimersByTime(BUDGET_MS);
      controller.abort();
      request.resolve();
      const error = await outcome;

      expect(error).toBeInstanceOf(GenerationDeadlineExceededError);
      expect(cancelledInside).toBe(false);
      expect(isGenerationCancelled()).toBe(false);
    });
  });
});
