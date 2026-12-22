import type { SimilarArtistCandidate } from '@/domain/repositories/discovery-catalog.port';
import { orderMultiSeedSimilarArtists } from './multi-seed-similar-artists';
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

describe('orderMultiSeedSimilarArtists', () => {
  it('keeps the single-seed band order, repeats included', () => {
    const only = [
      ...answer('A', 12),
      { name: 'Seed', match: 1 },
      { name: '  ', match: 1 },
      { name: ' A 1 ', match: 0.4 },
      ...answer('B', 20),
    ];

    const ordered = orderMultiSeedSimilarArtists([only], ['Seed']);

    expect(names(ordered)).toEqual(
      orderBySimilarityRankingBands(only)
        .map(({ name }) => name.trim())
        .filter((name) => name !== '' && name !== 'Seed'),
    );
    expect(names(ordered).filter((name) => name === 'A 1')).toHaveLength(2);
  });

  it('excludes every seed from every answer', () => {
    const ordered = orderMultiSeedSimilarArtists(
      [
        [{ name: 'gustavo cerati', match: 1 }, ...answer('A', 3)],
        [{ name: ' Soda Stereo ', match: 1 }, ...answer('B', 3)],
      ],
      ['Soda Stereo', 'Gustavo Cerati'],
    );

    expect(names(ordered)).toEqual(['A 1', 'B 1', 'A 2', 'B 2', 'A 3', 'B 3']);
  });

  it('leads with shared artists by summed similarity, without repeating them', () => {
    const ordered = orderMultiSeedSimilarArtists(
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

    expect(names(ordered)).toEqual(['Strong', 'Only A', 'Only B', 'Weak']);
  });

  it('compares similarity relative to the top of each answer', () => {
    const ordered = orderMultiSeedSimilarArtists(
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

    expect(names(ordered)[0]).toBe('Low scale');
  });

  it.each([
    ['zero', 0],
    ['missing', undefined],
  ])('does not count a %s match as sharing', (_case, match) => {
    const ordered = orderMultiSeedSimilarArtists(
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

    expect(names(ordered)).toEqual(['Only A', 'Only B', 'Padded']);
  });

  it('does not treat a repeat inside one answer as shared', () => {
    const ordered = orderMultiSeedSimilarArtists(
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

    expect(names(ordered)).toEqual(['Only A', 'Only B', 'Twice']);
  });

  it('gives every seed its turn when the answers are disjoint', () => {
    const ordered = names(
      orderMultiSeedSimilarArtists(
        [answer('A', 40), answer('B', 40), answer('C', 5)],
        ['First', 'Second', 'Third'],
      ),
    );

    expect(ordered).toHaveLength(85);
    expect(ordered.slice(0, 15).map((name) => name[0])).toEqual(
      Array.from({ length: 5 }, () => ['A', 'B', 'C']).flat(),
    );
    expect(ordered.filter((name) => name.startsWith('A'))).toEqual(
      names(orderBySimilarityRankingBands(answer('A', 40))),
    );
  });

  it('keeps the other seeds when one answer is empty', () => {
    const ordered = orderMultiSeedSimilarArtists(
      [answer('A', 3), []],
      ['First', 'Second'],
    );

    expect(names(ordered)).toEqual(['A 1', 'A 2', 'A 3']);
  });
});
