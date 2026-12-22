import { similarSongKey } from '@/domain/discovery/multi-seed-similar-tracks';
import { primaryArtistName } from '@/domain/discovery/similar-track-query';
import { CatalogWorkBudgetExhaustedError } from '@/domain/errors/catalog-work-budget.error';
import { isFatalCatalogError } from '@/domain/genre/catalog-resolve';
import type { CatalogProviderPort } from '@/domain/repositories/catalog-provider.port';
import type { DiscoveryArtistIdentity } from '@/domain/repositories/discovery-catalog.port';
import type { TrackAcceptance } from '@/domain/services/accepted-track-pool';
import { DuplicateTrackSpecification } from '@/domain/services/specifications/duplicate-track.specification';
import type { Track } from '@/domain/track/track.entity';
import {
  qualifiesInOrder,
  type ArtistFilterQualifier,
} from './artist-filter-qualifier';
import type { CatalogArtistIdentity } from './catalog-artist-identity';
import type { SimilarTrackRef } from './discover-similar-track-candidates';
import { asFallback } from './generation-metrics';

const duplicateTrack = new DuplicateTrackSpecification();

type Queue = {
  candidates: readonly SimilarTrackRef[];
  next: number;
  misses: number;
};

export async function resolveSimilarTrackQueues({
  catalog,
  queues,
  excludedTracks,
  limit,
  maxAttempts,
  triedSongs,
  onMatched,
  countsTowardLimit = () => true,
  acceptTrack,
  artistQualifier,
  identity,
}: {
  catalog: CatalogProviderPort;
  queues: readonly (readonly SimilarTrackRef[])[];
  excludedTracks: readonly Track[];
  limit: number;
  maxAttempts: number;
  triedSongs?: Set<string>;
  onMatched?: (matched: number) => void;
  countsTowardLimit?: (track: Track) => boolean;
  acceptTrack?: TrackAcceptance;
  artistQualifier?: ArtistFilterQualifier | null;
  identity: CatalogArtistIdentity;
}): Promise<{ tracks: Track[]; attempted: number }> {
  const resolved: Track[] = [];
  const seen = new Set<string>(excludedTracks.flatMap(songKeys));
  let counted = 0;
  let attempted = 0;

  const states: Queue[] = queues.map((candidates) => ({
    candidates,
    next: 0,
    misses: 0,
  }));
  const missMargin = Math.max(0, maxAttempts - limit);
  // A lone queue has nobody to take over its turns, so a budget only loses songs.
  let budgeted =
    states.filter((queue) => queue.candidates.length > 0).length > 1;

  const hasCandidates = (queue: Queue): boolean =>
    queue.next < queue.candidates.length;
  const missShare = (): number => {
    const active = states.filter(hasCandidates);
    const spent = states
      .filter((queue) => !hasCandidates(queue))
      .reduce((total, queue) => total + queue.misses, 0);
    return Math.floor((missMargin - spent) / Math.max(1, active.length));
  };
  const isOpen = (queue: Queue): boolean =>
    hasCandidates(queue) && (!budgeted || queue.misses < missShare());
  const isDone = (): boolean => counted >= limit || attempted >= maxAttempts;

  const takeTurn = async (queue: Queue): Promise<void> => {
    while (!isDone() && isOpen(queue)) {
      const index = queue.next;
      queue.next += 1;
      const candidate = queue.candidates[index];
      const songKey = triedSongs
        ? similarSongKey(candidate.artistName, candidate.name)
        : '';
      if (triedSongs?.has(songKey)) {
        continue;
      }
      if (
        artistQualifier &&
        !(await qualifiesInOrder(
          artistQualifier,
          queue.candidates,
          index,
          candidateArtist,
        ))
      ) {
        continue;
      }
      const scope = await asFallback(candidate.fallback, () =>
        candidateArtistScopeOf(identity, candidate),
      );
      if (scope === null) {
        continue;
      }

      triedSongs?.add(songKey);
      attempted += 1;
      const track = await asFallback(candidate.fallback, () =>
        scope
          ? catalog.resolveTrack(candidate.artistName, candidate.name, {
              artistId: scope,
            })
          : catalog.resolveTrack(candidate.artistName, candidate.name),
      );
      if (!track) {
        queue.misses += 1;
        onMatched?.(counted);
        continue;
      }
      const keys = songKeys(track);
      if (keys.some((key) => seen.has(key))) {
        queue.misses += 1;
        continue;
      }
      if (!(acceptTrack?.(track) ?? true)) {
        continue;
      }
      for (const key of keys) {
        seen.add(key);
      }
      resolved.push(track);
      const counts = countsTowardLimit(track);
      if (counts) {
        counted += 1;
      }
      onMatched?.(counted);
      if (counts) {
        return;
      }
    }
  };

  while (!isDone() && states.some(hasCandidates)) {
    if (!states.some(isOpen)) {
      budgeted = false;
    }
    for (const queue of states) {
      await takeTurn(queue);
    }
  }

  return { tracks: resolved, attempted };
}

function songKeys(track: Track): string[] {
  return [`id:${track.id.getValue()}`, `song:${duplicateTrack.keyFor(track)}`];
}

function candidateArtist(candidate: SimilarTrackRef): DiscoveryArtistIdentity {
  return (
    candidate.artist ?? {
      name: primaryArtistName(candidate.artistName) || candidate.artistName,
    }
  );
}

async function candidateArtistScopeOf(
  identity: CatalogArtistIdentity,
  candidate: SimilarTrackRef,
): Promise<string | null | undefined> {
  if (candidate.seedArtistId) {
    return candidate.seedArtistId;
  }
  if (!candidate.artist) {
    return undefined;
  }

  try {
    const artist = await identity.resolveCreditedArtist(candidate.artist.name);
    return artist?.id.getValue() ?? null;
  } catch (error) {
    if (
      isFatalCatalogError(error) ||
      error instanceof CatalogWorkBudgetExhaustedError
    ) {
      throw error;
    }
    return null;
  }
}
