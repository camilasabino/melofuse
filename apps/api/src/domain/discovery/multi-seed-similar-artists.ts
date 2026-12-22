import { normalizeArtistName } from '@/domain/artist/artist-name-match';
import type { SimilarArtistCandidate } from '@/domain/repositories/discovery-catalog.port';
import { orderBySimilarityRankingBands } from './similar-artist-ranking-bands';

const MIN_ANSWERS_TO_SHARE_AN_ARTIST = 2;

type SimilarArtistAnswer = readonly SimilarArtistCandidate[];

export function orderMultiSeedSimilarArtists(
  answers: readonly SimilarArtistAnswer[],
  seedNames: readonly string[],
): SimilarArtistCandidate[] {
  const seedKeys = new Set(seedNames.map(normalizeArtistName));
  const isEligible = ({ name }: SimilarArtistCandidate) =>
    name !== '' && !seedKeys.has(normalizeArtistName(name));
  const lanes = answers.map((answer) =>
    orderBySimilarityRankingBands(answer).map(trimName).filter(isEligible),
  );

  if (lanes.length === 1) {
    return lanes[0];
  }

  const shared = sharedArtists(answers).filter(isEligible);
  return takeInTurns([orderBySimilarityRankingBands(shared), ...lanes]);
}

function sharedArtists(
  answers: readonly SimilarArtistAnswer[],
): SimilarArtistCandidate[] {
  const totals = new Map<
    string,
    { artist: SimilarArtistCandidate; similarity: number; answers: number }
  >();

  for (const answer of answers) {
    const topMatch = Math.max(0, ...answer.map(({ match }) => match ?? 0));
    const counted = new Set<string>();
    for (const artist of answer.map(trimName)) {
      const key = normalizeArtistName(artist.name);
      const match = artist.match ?? 0;
      if (match <= 0 || counted.has(key)) {
        continue;
      }
      counted.add(key);
      const total = totals.get(key) ?? { artist, similarity: 0, answers: 0 };
      total.similarity += match / topMatch;
      total.answers += 1;
      totals.set(key, total);
    }
  }

  return [...totals.values()]
    .filter((total) => total.answers >= MIN_ANSWERS_TO_SHARE_AN_ARTIST)
    .sort((a, b) => b.similarity - a.similarity)
    .map((total) => total.artist);
}

function takeInTurns(
  queues: SimilarArtistCandidate[][],
): SimilarArtistCandidate[] {
  const ordered: SimilarArtistCandidate[] = [];
  const taken = new Set<string>();
  const cursors = queues.map((queue) => queue.values());
  let open = true;

  while (open) {
    open = false;
    for (const cursor of cursors) {
      for (let next = cursor.next(); !next.done; next = cursor.next()) {
        const key = normalizeArtistName(next.value.name);
        if (!taken.has(key)) {
          taken.add(key);
          ordered.push(next.value);
          open = true;
          break;
        }
      }
    }
  }

  return ordered;
}

function trimName(artist: SimilarArtistCandidate): SimilarArtistCandidate {
  return { ...artist, name: artist.name.trim() };
}
