import type { SimilarArtistCandidate } from '@/domain/repositories/discovery-catalog.port';
import {
  countSimilarArtists,
  similarArtistQueues,
} from './multi-seed-similar-artists';
import { orderBySimilarityRankingBands } from './similar-artist-ranking-bands';

function answer(
  prefix: string,
  length: number,
  match = (index: number) => 1 - index / (length + 1),
): SimilarArtistCandidate[] {
  return Array.from({ length }, (_, index) => ({
    name: `${prefix} ${index + 1}`,
    match: match(index),
  }));
}

function names(candidates: readonly SimilarArtistCandidate[]): string[] {
  return candidates.map(({ name }) => name);
}

describe('similarArtistQueues', () => {
  it('keeps one queue for one seed, in band order with repeats', () => {
    const only = [
      ...answer('A', 12),
      { name: 'Seed', match: 1 },
      { name: '  ', match: 1 },
      { name: ' A 1 ', match: 0.4 },
      ...answer('B', 20),
    ];

    const queues = similarArtistQueues([only], ['Seed']);

    expect(queues).toHaveLength(1);
    expect(names(queues[0])).toEqual(
      orderBySimilarityRankingBands(only)
        .map(({ name }) => name.trim())
        .filter((name) => name !== '' && name !== 'Seed'),
    );
    expect(countSimilarArtists(queues)).toBe(33);
  });

  it('excludes every seed from every answer', () => {
    const queues = similarArtistQueues(
      [
        [{ name: 'gustavo cerati', match: 1 }, ...answer('A', 3)],
        [{ name: ' Soda Stereo ', match: 1 }, ...answer('B', 3)],
      ],
      ['Soda Stereo', 'Gustavo Cerati'],
    );

    expect(queues.map(names)).toEqual([
      [],
      ['A 1', 'A 2', 'A 3'],
      ['B 1', 'B 2', 'B 3'],
    ]);
  });

  it('puts shared artists first, by summed similarity', () => {
    const [shared, first, second] = similarArtistQueues(
      [
        [
          { name: 'Only A', match: 1 },
          { name: 'Weak', match: 0.2 },
          { name: 'Strong', match: 0.9 },
        ],
        [
          { name: 'Only B', match: 1 },
          { name: 'weak', match: 0.3 },
          { name: 'Strong', match: 0.8 },
        ],
      ],
      ['First', 'Second'],
    );

    expect(names(shared)).toEqual(['Strong', 'Weak']);
    expect(countSimilarArtists([shared, first, second])).toBe(4);
  });

  it('compares similarity relative to the top of each answer', () => {
    const [shared] = similarArtistQueues(
      [
        [
          { name: 'Top of A', match: 1 },
          { name: 'High scale', match: 0.6 },
        ],
        [
          { name: 'Top of B', match: 0.1 },
          { name: 'Low scale', match: 0.09 },
        ],
        [
          { name: 'High scale', match: 0.6 },
          { name: 'Low scale', match: 0.6 },
        ],
      ],
      ['First', 'Second', 'Third'],
    );

    expect(names(shared)[0]).toBe('Low scale');
  });

  it.each([
    ['zero', 0],
    ['missing', undefined],
  ])('does not count a %s match as sharing', (_case, match) => {
    const [shared] = similarArtistQueues(
      [
        [
          { name: 'Only A', match: 1 },
          { name: 'Padded', match },
        ],
        [
          { name: 'Only B', match: 1 },
          { name: 'Padded', match: 1 },
        ],
      ],
      ['First', 'Second'],
    );

    expect(shared).toEqual([]);
  });

  it('does not treat a repeat inside one answer as shared', () => {
    const queues = similarArtistQueues(
      [
        [
          { name: 'Only A', match: 1 },
          { name: 'Twice', match: 0.9 },
          { name: 'Twice', match: 0.8 },
        ],
        [{ name: 'Only B', match: 1 }],
      ],
      ['First', 'Second'],
    );

    expect(queues[0]).toEqual([]);
    expect(countSimilarArtists(queues)).toBe(3);
  });

  it('keeps an empty queue for a seed without an answer', () => {
    const queues = similarArtistQueues(
      [answer('A', 3), []],
      ['First', 'Second'],
    );

    expect(queues.map(names)).toEqual([[], ['A 1', 'A 2', 'A 3'], []]);
  });
});
