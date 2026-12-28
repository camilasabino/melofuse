import {
  ARTIST_IDENTITY_SEARCH_WINDOW,
  normalizeArtistName,
  pickUnambiguousArtist,
} from '@/domain/artist/artist-name-match';
import type { Artist } from '@/domain/artist/artist.entity';
import { MAX_DISCOVER_ARTISTS } from '@/domain/constants';
import type { CatalogProviderPort } from '@/domain/repositories/catalog-provider.port';
import type { SimilarArtistCandidate } from '@/domain/repositories/discovery-catalog.port';
import {
  qualifiesInOrder,
  type ArtistFilterQualifier,
} from './artist-filter-qualifier';
import { searchArtistIdentity } from './artist-search-metrics';

const MAX_CONSECUTIVE_DISCOVER_SEED_MISSES = 10;

export type ResolvedSimilarArtist = {
  id: string;
  name: string;
  imageUrl?: string | null;
};

type Queue = {
  candidates: readonly SimilarArtistCandidate[];
  next: number;
  consecutiveMisses: number;
};

export async function resolveSimilarArtistQueues({
  catalog,
  queues,
  seedIds,
  limit,
  uncountedIds = [],
  artistQualifier,
  onResolved,
  isOutOfTime,
}: {
  catalog: CatalogProviderPort;
  queues: readonly (readonly SimilarArtistCandidate[])[];
  seedIds: readonly string[];
  limit: number;
  uncountedIds?: readonly string[];
  artistQualifier: ArtistFilterQualifier | null;
  onResolved: (resolvedCount: number) => void;
  isOutOfTime: (resolvedCount: number, msPerSearch: number) => boolean;
}): Promise<ResolvedSimilarArtist[]> {
  const resolved: ResolvedSimilarArtist[] = [];
  const takenIds = new Set<string>(seedIds);
  const takenNames = new Set<string>();
  const uncounted = new Set(uncountedIds);
  let counted = 0;
  const isFull = (): boolean =>
    counted >= limit || resolved.length >= MAX_DISCOVER_ARTISTS;
  const startedAt = performance.now();
  let searches = 0;
  // A lone queue has nobody to take over its turns, so dropping it only loses songs.
  const maxConsecutiveMisses =
    queues.filter((candidates) => candidates.length > 0).length > 1
      ? MAX_CONSECUTIVE_DISCOVER_SEED_MISSES
      : Number.POSITIVE_INFINITY;

  const claimName = (name: string): boolean => {
    if (queues.length === 1) {
      return true;
    }
    const key = normalizeArtistName(name);
    if (takenNames.has(key)) {
      return false;
    }
    takenNames.add(key);
    return true;
  };
  const isOpen = (queue: Queue): boolean =>
    queue.next < queue.candidates.length &&
    queue.consecutiveMisses < maxConsecutiveMisses;
  const outOfTime = (): boolean =>
    searches > 0 &&
    isOutOfTime(resolved.length, (performance.now() - startedAt) / searches);

  const takeTurn = async (queue: Queue): Promise<void> => {
    while (isOpen(queue) && !outOfTime()) {
      const index = queue.next;
      queue.next += 1;
      const { name } = queue.candidates[index];
      if (!claimName(name)) {
        continue;
      }
      if (
        artistQualifier &&
        !(await qualifiesInOrder(
          artistQualifier,
          queue.candidates,
          index,
          (candidate) => candidate,
        ))
      ) {
        continue;
      }

      searches += 1;
      const artist = await findUnambiguousArtist(catalog, name);
      if (!artist || takenIds.has(artist.id.getValue())) {
        queue.consecutiveMisses += 1;
        continue;
      }
      const id = artist.id.getValue();
      queue.consecutiveMisses = 0;
      takenIds.add(id);
      resolved.push({
        id,
        name: artist.name,
        imageUrl: artist.imageUrl ?? null,
      });
      counted += uncounted.has(id) ? 0 : 1;
      onResolved(resolved.length);
      return;
    }
  };

  let open: Queue[] = queues.map((candidates) => ({
    candidates,
    next: 0,
    consecutiveMisses: 0,
  }));
  while (open.length > 0 && !isFull() && !outOfTime()) {
    for (const queue of open) {
      if (isFull()) {
        break;
      }
      await takeTurn(queue);
    }
    open = open.filter(isOpen);
  }

  return resolved;
}

async function findUnambiguousArtist(
  catalog: CatalogProviderPort,
  name: string,
): Promise<Artist | undefined> {
  const { match } = await searchArtistIdentity(
    name,
    () => catalog.searchArtists(name, ARTIST_IDENTITY_SEARCH_WINDOW),
    pickUnambiguousArtist,
  );
  return match;
}
