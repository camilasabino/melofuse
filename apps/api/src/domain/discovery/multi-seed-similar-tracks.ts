import type { PopularityMode } from '@melofuse/contracts';
import { normalizeArtistName } from '@/domain/artist/artist-name-match';
import { TrackNormalizer } from '@/domain/services/track-normalizer';
import { orderSimilarTrackCandidates } from './similar-track-familiarity';
import { artistNameVariants, primaryArtistName } from './similar-track-query';

const SIMILAR_TRACK_TAIL_MATCH = 0.01;
const MIN_ANSWERS_TO_SHARE_A_TRACK = 2;

const titleNormalizer = new TrackNormalizer();

export type SimilarSong = {
  name: string;
  artistName: string;
  playcount?: number;
  /** `match` divided by the best `match` of the same Last.fm answer. */
  relativeMatch?: number;
};

export type SeedArtist = { id: string; name: string };

export function similarSongKey(artistName: string, title: string): string {
  const artist = primaryArtistName(artistName) || artistName;
  return `${normalizeArtistName(artist)}|${titleNormalizer.normalize(title)}`;
}

export function withRelativeMatch<T extends { match?: number }>(
  answer: readonly T[],
): Array<T & { relativeMatch?: number }> {
  const topMatch = answer.reduce(
    (top, { match }) => Math.max(top, match ?? 0),
    0,
  );
  return answer.map((candidate) => ({
    ...candidate,
    relativeMatch:
      candidate.match === undefined || topMatch <= 0
        ? undefined
        : candidate.match / topMatch,
  }));
}

export function similarTrackQueues<T extends SimilarSong>(
  lanes: readonly T[][],
): T[][] {
  if (lanes.length === 1) {
    return [...lanes];
  }
  return [sharedSongs(lanes), ...lanes];
}

export function orderSimilarSongQueue<T extends SimilarSong>(
  queue: T[],
  mode: PopularityMode,
  needed: number,
  random: () => number,
): T[] {
  const ordered = orderSimilarTrackCandidates(queue, mode, needed, random);
  return [
    ...ordered.filter((song) => !isTail(song)),
    ...ordered.filter(isTail),
  ];
}

export function seedArtistSongQueues<T extends SimilarSong>(
  lists: readonly (readonly T[])[],
  seedArtists: readonly SeedArtist[],
): Array<Array<T & { seedArtistId: string }>> {
  const queues = seedArtists.map((): Array<T & { seedArtistId: string }> => []);
  const listed = new Map<string, T>();

  for (const list of lists) {
    const added: Array<[string, T]> = [];
    for (const song of list) {
      const index = seedArtistIndex(song.artistName, seedArtists);
      if (index < 0) {
        continue;
      }
      const key = similarSongKey(song.artistName, song.name);
      const earlier = listed.get(key);
      if (earlier) {
        keepStrongerMatch(earlier, song);
        continue;
      }
      const queued = { ...song, seedArtistId: seedArtists[index].id };
      queues[index].push(queued);
      added.push([key, queued]);
    }
    for (const [key, queued] of added) {
      listed.set(key, queued);
    }
  }

  return queues;
}

export function countSimilarSongs(
  lanes: readonly (readonly SimilarSong[])[],
): number {
  if (lanes.length === 1) {
    return lanes[0].length;
  }
  return new Set(
    lanes.flat().map((song) => similarSongKey(song.artistName, song.name)),
  ).size;
}

function seedArtistIndex(
  artistName: string,
  seedArtists: readonly SeedArtist[],
): number {
  const variants = [
    primaryArtistName(artistName),
    ...artistNameVariants(artistName),
  ].map(normalizeArtistName);
  for (const variant of variants) {
    const index = seedArtists.findIndex(
      ({ name }) => normalizeArtistName(name) === variant,
    );
    if (index >= 0) {
      return index;
    }
  }
  return -1;
}

function sharedSongs<T extends SimilarSong>(lanes: readonly T[][]): T[] {
  const totals = new Map<string, { song: T; best: number; answers: number }>();

  for (const lane of lanes) {
    const counted = new Set<string>();
    for (const song of lane) {
      const key = similarSongKey(song.artistName, song.name);
      const match = song.relativeMatch;
      if (match === undefined || isTail(song) || counted.has(key)) {
        continue;
      }
      counted.add(key);
      const total = totals.get(key) ?? { song, best: match, answers: 0 };
      total.best = Math.max(total.best, match);
      total.answers += 1;
      totals.set(key, total);
    }
  }

  return [...totals.values()]
    .filter((total) => total.answers >= MIN_ANSWERS_TO_SHARE_A_TRACK)
    .map((total) => ({ ...total.song, relativeMatch: total.best }));
}

function keepStrongerMatch(kept: SimilarSong, other: SimilarSong): void {
  if (kept.relativeMatch === undefined) {
    return;
  }
  kept.relativeMatch =
    other.relativeMatch === undefined
      ? undefined
      : Math.max(kept.relativeMatch, other.relativeMatch);
}

function isTail({ relativeMatch }: SimilarSong): boolean {
  return (
    relativeMatch !== undefined && relativeMatch < SIMILAR_TRACK_TAIL_MATCH
  );
}
