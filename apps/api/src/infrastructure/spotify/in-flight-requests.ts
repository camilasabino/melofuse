import {
  currentCancellationSignal,
  holdUntilSettled,
  runCancellable,
  throwIfGenerationStopped,
  unlessStopped,
} from '@/application/services/generation-cancellation';
import { GenerationStoppedError } from '@/domain/errors/generation-stopped.error';

export type ReadOutcome<T> = { value: T } | { error: Error };

/** Keyed by the id asked for. An id with no outcome does not exist. */
export type ReadOutcomes<T> = ReadonlyMap<string, ReadOutcome<T>>;

type SharedRead = {
  result: Promise<ReadOutcomes<unknown>>;
  abandoned: AbortController;
  waiting: number;
  pinned: boolean;
};

export class InFlightRequests {
  private readonly shared = new Map<string, SharedRead>();
  private readonly queues = new Map<string, Promise<unknown>>();

  /**
   * Joins the reads already in flight for some of the ids and starts one read
   * for the rest. A shared read belongs to no single caller: it is cancelled
   * only once every caller waiting for it has cancelled.
   */
  async shareMany<T>(
    namespace: string,
    ids: readonly string[],
    run: (ids: string[]) => Promise<ReadOutcomes<T>>,
  ): Promise<ReadOutcomes<T>> {
    throwIfGenerationStopped();
    const wanted = new Map<SharedRead, string[]>();
    const unclaimed: string[] = [];
    for (const id of new Set(ids)) {
      const pending = this.shared.get(keyOf(namespace, id));
      if (pending && !pending.abandoned.signal.aborted) {
        wanted.set(pending, [...(wanted.get(pending) ?? []), id]);
      } else {
        unclaimed.push(id);
      }
    }
    if (unclaimed.length > 0) {
      wanted.set(this.start(namespace, unclaimed, run), unclaimed);
    }

    const reads = [...wanted];
    // Every read is waited for, so one failure neither discards the others nor
    // lets a cancelled caller finish before the reads it abandoned.
    const settled = await Promise.allSettled(
      reads.map(([read]) => this.join(read)),
    );

    const outcomes = new Map<string, ReadOutcome<T>>();
    for (const [index, [, readIds]] of reads.entries()) {
      const read = settled[index];
      if (read.status === 'rejected') {
        const error = toError(read.reason);
        if (error instanceof GenerationStoppedError) {
          throw error;
        }
        readIds.forEach((id) => outcomes.set(id, { error }));
        continue;
      }
      for (const id of readIds) {
        const outcome = read.value.get(id) as ReadOutcome<T> | undefined;
        if (outcome) {
          outcomes.set(id, outcome);
        }
      }
    }
    return outcomes;
  }

  queue<T>(key: string, run: () => Promise<T>): Promise<T> {
    const result = (this.queues.get(key) ?? Promise.resolve()).then(run);
    const settled = result
      .catch(() => undefined)
      .then(() => {
        if (this.queues.get(key) === settled) {
          this.queues.delete(key);
        }
      });
    this.queues.set(key, settled);
    return result;
  }

  private async join(read: SharedRead): Promise<ReadOutcomes<unknown>> {
    const signal = currentCancellationSignal();
    if (!signal) {
      read.pinned = true;
      return read.result;
    }

    read.waiting += 1;
    const leave = () => {
      read.waiting -= 1;
      if (read.waiting === 0 && !read.pinned) {
        read.abandoned.abort();
      }
    };
    signal.addEventListener('abort', leave, { once: true });
    try {
      return await unlessStopped(read.result);
    } finally {
      signal.removeEventListener('abort', leave);
      // Nobody else holds a slot for a read its last caller has left.
      if (read.abandoned.signal.aborted) {
        void holdUntilSettled(read.result);
      }
    }
  }

  private start<T>(
    namespace: string,
    ids: string[],
    run: (ids: string[]) => Promise<ReadOutcomes<T>>,
  ): SharedRead {
    const abandoned = new AbortController();
    const keys = ids.map((id) => keyOf(namespace, id));
    const result = runCancellable(abandoned.signal, async () =>
      run(ids),
    ).finally(() => {
      for (const key of keys) {
        if (this.shared.get(key)?.abandoned === abandoned) {
          this.shared.delete(key);
        }
      }
    });
    const read: SharedRead = { result, abandoned, waiting: 0, pinned: false };
    keys.forEach((key) => this.shared.set(key, read));
    return read;
  }
}

export function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

function keyOf(namespace: string, id: string): string {
  return `${namespace}:${id}`;
}
