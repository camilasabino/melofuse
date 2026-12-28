import {
  currentCancellationSignal,
  runCancellable,
  withinGenerationDeadline,
} from '@/application/services/generation-cancellation';
import { GenerationCancelledError } from '@/domain/errors/generation-cancelled.error';
import { GenerationDeadlineExceededError } from '@/domain/errors/generation-deadline-exceeded.error';
import {
  InFlightRequests,
  type ReadOutcome,
  type ReadOutcomes,
} from './in-flight-requests';

const nextTick = () => new Promise((resolve) => setImmediate(resolve));

type HeldRead = {
  ids: string[];
  signal: AbortSignal | undefined;
  answer(outcomes?: ReadOutcomes<string>): void;
  fail(error: Error): void;
};

const valuesOf = (ids: readonly string[]): ReadOutcomes<string> =>
  new Map(ids.map((id) => [id, { value: `value-${id}` }]));

function heldReads() {
  const inFlight = new InFlightRequests();
  const reads: HeldRead[] = [];
  const run = (ids: string[]) =>
    new Promise<ReadOutcomes<string>>((resolve, reject) => {
      reads.push({
        ids,
        signal: currentCancellationSignal(),
        answer: (outcomes = valuesOf(ids)) => resolve(outcomes),
        fail: reject,
      });
    });
  const share = (ids: string[], signal?: AbortSignal, namespace = 'artist') => {
    const read = () => inFlight.shareMany(namespace, ids, run);
    return signal ? runCancellable(signal, read) : read();
  };
  const asked = () => reads.map((read) => read.ids);

  return { reads, share, asked };
}

describe('InFlightRequests.shareMany', () => {
  it('starts one read for all the ids and answers each of them', async () => {
    const { reads, share, asked } = heldReads();

    const outcomes = share(['a', 'b', 'a']);
    reads[0].answer();

    await expect(outcomes).resolves.toEqual(valuesOf(['a', 'b']));
    expect(asked()).toEqual([['a', 'b']]);
  });

  it('joins the ids already in flight and reads only the rest', async () => {
    const { reads, share, asked } = heldReads();
    const first = share(['a', 'b', 'c']);
    const second = share(['b', 'c', 'd']);

    expect(asked()).toEqual([['a', 'b', 'c'], ['d']]);
    reads[0].answer();
    reads[1].answer();

    await expect(first).resolves.toEqual(valuesOf(['a', 'b', 'c']));
    await expect(second).resolves.toEqual(valuesOf(['b', 'c', 'd']));
  });

  it('gathers ids from several reads without starting another', async () => {
    const { reads, share, asked } = heldReads();
    const first = share(['a', 'b']);
    const second = share(['c', 'd']);
    const across = share(['b', 'c']);

    expect(asked()).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
    reads.forEach((read) => read.answer());

    await expect(across).resolves.toEqual(valuesOf(['b', 'c']));
    await Promise.all([first, second]);
  });

  it('does not share the same id between namespaces', async () => {
    const { reads, share, asked } = heldReads();
    const argentina = share(['a'], undefined, 'track:AR');
    const britain = share(['a'], undefined, 'track:GB');

    expect(asked()).toEqual([['a'], ['a']]);
    reads.forEach((read) => read.answer());
    await Promise.all([argentina, britain]);
  });

  it('reads an id again once its read has settled', async () => {
    const { reads, share, asked } = heldReads();
    const first = share(['a', 'b']);
    reads[0].answer();
    await first;

    const second = share(['a']);
    reads[1].answer();

    await second;
    expect(asked()).toEqual([['a', 'b'], ['a']]);
  });

  it('leaves out an id the read did not answer', async () => {
    const { reads, share } = heldReads();
    const outcomes = share(['a', 'gone']);

    reads[0].answer(valuesOf(['a']));

    await expect(outcomes).resolves.toEqual(valuesOf(['a']));
  });

  it('fails only the ids of the read that failed', async () => {
    const { reads, share } = heldReads();
    const other = share(['a']);
    const mixed = share(['a', 'b']);
    const error = new Error('rate limited');

    reads[0].fail(error);
    await nextTick();
    reads[1].answer();

    await expect(mixed).resolves.toEqual(
      new Map<string, ReadOutcome<string>>([
        ['a', { error }],
        ['b', { value: 'value-b' }],
      ]),
    );
    await expect(other).resolves.toEqual(new Map([['a', { error }]]));
  });
});

describe('InFlightRequests cancellation', () => {
  it('keeps reading for the others when the caller that started it cancels', async () => {
    const { reads, share, asked } = heldReads();
    const initiator = new AbortController();
    const other = new AbortController();
    const first = share(['a', 'b', 'c'], initiator.signal);
    const second = share(['b'], other.signal);

    initiator.abort();
    expect(reads[0].signal?.aborted).toBe(false);
    await expect(first).rejects.toThrow(GenerationCancelledError);

    reads[0].answer();
    await expect(second).resolves.toEqual(valuesOf(['b']));
    expect(asked()).toEqual([['a', 'b', 'c']]);
  });

  it('counts a caller once per read, however many of its ids it wants', async () => {
    const { reads, share } = heldReads();
    const one = new AbortController();
    const two = new AbortController();
    const first = share(['a', 'b', 'c'], one.signal);
    const second = share(['a', 'b', 'c'], two.signal);

    two.abort();
    expect(reads[0].signal?.aborted).toBe(false);
    await expect(second).rejects.toThrow(GenerationCancelledError);

    reads[0].answer();
    await expect(first).resolves.toEqual(valuesOf(['a', 'b', 'c']));
  });

  it('abandons only the reads nobody else is waiting for', async () => {
    const { reads, share } = heldReads();
    const other = new AbortController();
    const leaving = new AbortController();
    const shared = share(['a', 'b'], other.signal);
    const mixed = share(['b', 'c'], leaving.signal);
    const mixedSettled = jest.fn();
    void mixed.catch(mixedSettled);

    leaving.abort();
    await nextTick();

    expect(reads.map((read) => read.signal?.aborted)).toEqual([false, true]);
    expect(mixedSettled).not.toHaveBeenCalled();
    reads[1].answer();
    await expect(mixed).rejects.toThrow(GenerationCancelledError);
    reads[0].answer();
    await expect(shared).resolves.toEqual(valuesOf(['a', 'b']));
  });

  it('keeps the last caller open until every read it abandoned settles', async () => {
    const { reads, share } = heldReads();
    const one = new AbortController();
    const two = new AbortController();
    const first = share(['a'], one.signal);
    const second = share(['a', 'b'], two.signal);
    const lastSettled = jest.fn();
    void second.catch(lastSettled);

    one.abort();
    await expect(first).rejects.toThrow(GenerationCancelledError);
    two.abort();
    await nextTick();
    expect(reads.map((read) => read.signal?.aborted)).toEqual([true, true]);

    reads[0].answer();
    await nextTick();
    expect(lastSettled).not.toHaveBeenCalled();
    reads[1].fail(new Error('late'));
    await expect(second).rejects.toThrow(GenerationCancelledError);
  });

  it('never cancels a read a caller without cancellation is waiting for', async () => {
    const { reads, share } = heldReads();
    const controller = new AbortController();
    const cancellable = share(['a', 'b'], controller.signal);
    const plain = share(['b']);

    controller.abort();
    expect(reads[0].signal?.aborted).toBe(false);
    await expect(cancellable).rejects.toThrow(GenerationCancelledError);

    reads[0].answer();
    await expect(plain).resolves.toEqual(valuesOf(['b']));
  });

  it('starts over instead of joining a read that was abandoned', async () => {
    const { reads, share, asked } = heldReads();
    const controller = new AbortController();
    const abandoned = share(['a', 'b'], controller.signal);
    void abandoned.catch(() => undefined);
    controller.abort();
    await nextTick();

    const late = share(['a']);
    expect(asked()).toEqual([['a', 'b'], ['a']]);

    // The abandoned read settling must not unregister the one that replaced it.
    reads[0].answer();
    await expect(abandoned).rejects.toThrow(GenerationCancelledError);
    const joined = share(['a']);
    expect(asked()).toHaveLength(2);
    reads[1].answer();
    await expect(Promise.all([late, joined])).resolves.toEqual([
      valuesOf(['a']),
      valuesOf(['a']),
    ]);
  });

  it('starts nothing for a caller that has already cancelled', async () => {
    const { share, asked } = heldReads();
    const controller = new AbortController();
    controller.abort();

    await expect(share(['a'], controller.signal)).rejects.toThrow(
      GenerationCancelledError,
    );
    expect(asked()).toEqual([]);
  });

  it('reports the deadline of the caller, not a cancellation', async () => {
    const { reads, share } = heldReads();
    const patient = share(['a', 'b']);

    const expired = withinGenerationDeadline(() => share(['a']), 5);

    await expect(expired).rejects.toThrow(GenerationDeadlineExceededError);
    reads[0].answer();
    await expect(patient).resolves.toEqual(valuesOf(['a', 'b']));
  });
});
