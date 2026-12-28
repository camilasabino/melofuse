import { AsyncLocalStorage } from 'node:async_hooks';
import { GenerationCancelledError } from '@/domain/errors/generation-cancelled.error';
import { GenerationDeadlineExceededError } from '@/domain/errors/generation-deadline-exceeded.error';
import type { GenerationStoppedError } from '@/domain/errors/generation-stopped.error';
import { GENERATION_DEADLINE_MS } from './generation-deadline.policy';
import {
  recordGenerationStop,
  type GenerationStopReason,
} from './generation-stop-metrics';

type StopScope = {
  signal: AbortSignal;
  outstanding: Set<Promise<void>>;
  deadlineStartedAt?: number;
};

const scope = new AsyncLocalStorage<StopScope>();

/** A cancelled run settles only after the requests it already sent have. */
export async function runCancellable<T>(
  signal: AbortSignal,
  run: () => Promise<T>,
): Promise<T> {
  const outstanding = new Set<Promise<void>>();
  const stoppedAt = watchStop(signal);
  try {
    return await scope.run({ signal, outstanding }, run);
  } finally {
    const at = stoppedAt();
    if (signal.aborted) {
      await settleStop(outstanding, at, 'cancelled');
    }
  }
}

/**
 * Bounds one generation's work. When the budget elapses first, the run stops
 * like a cancelled one (no new provider work, queued waits released, requests
 * already sent settle) and fails with the deadline error. The stop that latches
 * first decides the outcome. Work that finished before the budget is never
 * discarded: the timer is cleared as soon as `work` settles.
 */
export async function withinGenerationDeadline<T>(
  work: () => Promise<T>,
  budgetMs: number = GENERATION_DEADLINE_MS,
): Promise<T> {
  const parent = scope.getStore();
  const expiry = new AbortController();
  const signal = parent
    ? AbortSignal.any([parent.signal, expiry.signal])
    : expiry.signal;
  const outstanding = parent?.outstanding ?? new Set<Promise<void>>();
  const stoppedAt = watchStop(signal);
  const deadlineStartedAt = parent?.deadlineStartedAt ?? performance.now();
  const timer = setTimeout(
    () => expiry.abort(new GenerationDeadlineExceededError()),
    budgetMs,
  );
  timer.unref();

  let outcome: { value: T } | { error: unknown };
  try {
    outcome = {
      value: await scope.run({ signal, outstanding, deadlineStartedAt }, work),
    };
  } catch (error) {
    outcome = { error };
  } finally {
    clearTimeout(timer);
  }

  const at = stoppedAt();
  if (signal.aborted) {
    const deadlineLatched = isDeadlineReason(signal);
    await settleStop(outstanding, at, deadlineLatched ? 'deadline' : null);
    if (deadlineLatched) {
      throw new GenerationDeadlineExceededError();
    }
  }
  if ('error' in outcome) {
    throw outcome.error;
  }
  return outcome.value;
}

/**
 * Registers a sent request, so that a stopped run keeps its concurrency slot
 * while any of them is still in flight.
 */
export function holdUntilSettled<T>(request: Promise<T>): Promise<T> {
  const outstanding = scope.getStore()?.outstanding;
  if (outstanding) {
    const settled: Promise<void> = request.then(forget, forget);
    function forget(): void {
      outstanding?.delete(settled);
    }
    outstanding.add(settled);
  }
  return request;
}

/** Time spent under the current generation deadline, if one applies. */
export function generationElapsedMs(): number | undefined {
  const startedAt = scope.getStore()?.deadlineStartedAt;
  return startedAt === undefined ? undefined : performance.now() - startedAt;
}

export function currentCancellationSignal(): AbortSignal | undefined {
  return scope.getStore()?.signal;
}

/** The user or the connection cancelled. A deadline is not a cancellation. */
export function isGenerationCancelled(): boolean {
  const signal = currentCancellationSignal();
  return signal?.aborted === true && !isDeadlineReason(signal);
}

export function isGenerationStopped(): boolean {
  return currentCancellationSignal()?.aborted === true;
}

export function throwIfGenerationStopped(): void {
  const signal = currentCancellationSignal();
  if (signal?.aborted) {
    throw stopErrorOf(signal);
  }
}

/** Stops waiting on a stop. The awaited work itself is not interrupted. */
export function unlessStopped<T>(wait: Promise<T>): Promise<T> {
  const signal = currentCancellationSignal();
  if (!signal) {
    return wait;
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(stopErrorOf(signal));
    const stopListening = () => signal.removeEventListener('abort', onAbort);
    if (signal.aborted) {
      onAbort();
    } else {
      signal.addEventListener('abort', onAbort, { once: true });
    }
    wait.then(
      (value) => {
        stopListening();
        resolve(value);
      },
      (error: unknown) => {
        stopListening();
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

function isDeadlineReason(signal: AbortSignal): boolean {
  return signal.reason instanceof GenerationDeadlineExceededError;
}

function stopErrorOf(signal: AbortSignal): GenerationStoppedError {
  return isDeadlineReason(signal)
    ? new GenerationDeadlineExceededError()
    : new GenerationCancelledError();
}

function watchStop(signal: AbortSignal): () => number | null {
  if (signal.aborted) {
    const at = performance.now();
    return () => at;
  }
  let stoppedAt: number | null = null;
  const onAbort = () => {
    stoppedAt = performance.now();
  };
  signal.addEventListener('abort', onAbort, { once: true });
  return () => {
    signal.removeEventListener('abort', onAbort);
    return stoppedAt;
  };
}

async function settleStop(
  outstanding: ReadonlySet<Promise<void>>,
  stoppedAt: number | null,
  report: GenerationStopReason | null,
): Promise<void> {
  await Promise.all(outstanding);
  if (report !== null && stoppedAt !== null) {
    recordGenerationStop(report, performance.now() - stoppedAt);
  }
}
