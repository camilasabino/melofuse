import { SpotifyProviderError } from '@/domain/errors/spotify-provider.error';
import { isFatalCatalogError } from '@/domain/genre/catalog-resolve';
import type { CatalogLookup } from '@/domain/repositories/catalog-provider.port';
import {
  toError,
  type InFlightRequests,
  type ReadOutcome,
  type ReadOutcomes,
} from './in-flight-requests';
import { assertSpotifyResourceId } from './spotify-resource-id';

// Business Tier's cap for artists and tracks. Personal allows 100 tracks.
export const MAX_IDS_PER_REQUEST = 50;
const HTTP_BAD_REQUEST = 400;
const HTTP_NOT_FOUND = 404;

export type CatalogReads<T> = {
  operation: string;
  namespace: string;
  cached: (id: string) => Promise<T | null>;
  readOne: (id: string) => Promise<T>;
  readMany: (ids: readonly string[]) => Promise<ReadOutcomes<T>>;
};

export async function lookupByIds<T>(
  ids: readonly string[],
  reads: CatalogReads<T>,
  inFlight: InFlightRequests,
): Promise<CatalogLookup<T>> {
  const found = new Map<string, T>();
  const failed = new Map<string, Error>();
  const valid = [...new Set(ids)].filter((id) => {
    const rejection = rejectionOf(reads.operation, id);
    if (rejection) {
      failed.set(id, rejection);
    }
    return !rejection;
  });

  const cached = await Promise.all(valid.map((id) => reads.cached(id)));
  const missing = valid.filter((id, index) => {
    const hit = cached[index];
    if (hit) {
      found.set(id, hit);
    }
    return !hit;
  });

  while (missing.length > 0) {
    const chunk = missing.splice(0, MAX_IDS_PER_REQUEST);
    const outcomes = await inFlight.shareMany(
      reads.namespace,
      chunk,
      (unclaimed) => readUncached(unclaimed, reads),
    );
    for (const [id, outcome] of outcomes) {
      if ('error' in outcome) {
        failed.set(id, outcome.error);
      } else {
        found.set(id, outcome.value);
      }
    }

    const halt = chunk
      .map((id) => failed.get(id))
      .find((error) => isFatalCatalogError(error));
    if (halt) {
      missing.splice(0).forEach((id) => failed.set(id, halt));
    }
  }

  return { found, failed };
}

async function readUncached<T>(
  ids: readonly string[],
  reads: CatalogReads<T>,
): Promise<ReadOutcomes<T>> {
  if (ids.length === 1) {
    return new Map([[ids[0], { value: await reads.readOne(ids[0]) }]]);
  }

  try {
    return await reads.readMany(ids);
  } catch (error) {
    if (!isRejectedWith(error, HTTP_BAD_REQUEST)) {
      throw error;
    }
  }
  // Spotify does not document how it answers a batch with one unusable id.
  return readOneByOne(ids, reads);
}

async function readOneByOne<T>(
  ids: readonly string[],
  reads: CatalogReads<T>,
): Promise<ReadOutcomes<T>> {
  const outcomes = new Map<string, ReadOutcome<T>>();
  for (const [index, id] of ids.entries()) {
    try {
      outcomes.set(id, { value: await reads.readOne(id) });
    } catch (reason) {
      const error = toError(reason);
      if (isFatalCatalogError(error)) {
        ids.slice(index).forEach((unread) => outcomes.set(unread, { error }));
        break;
      }
      if (!isRejectedWith(error, HTTP_NOT_FOUND)) {
        outcomes.set(id, { error });
      }
    }
  }
  return outcomes;
}

function rejectionOf(operation: string, id: string): Error | null {
  try {
    assertSpotifyResourceId(operation, id);
    return null;
  } catch (error) {
    return toError(error);
  }
}

function isRejectedWith(error: unknown, status: number): boolean {
  return (
    error instanceof SpotifyProviderError && error.failure.status === status
  );
}
