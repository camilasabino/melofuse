import { PopularityMode } from '@melofuse/contracts';
import {
  orderSimilarSongQueue,
  seedArtistSongQueues,
  similarSongKey,
  similarTrackQueues,
  withRelativeMatch,
} from './multi-seed-similar-tracks';

const names = (songs: ReadonlyArray<{ name: string }>) =>
  songs.map((song) => song.name);

describe('similarSongKey', () => {
  it('merges versions by the same primary artist only', () => {
    const key = similarSongKey('Sade', 'Paradise');

    expect(similarSongKey('Sade feat. Guest', 'Paradise - Remastered')).toBe(
      key,
    );
    expect(similarSongKey('Coverist', 'Paradise')).not.toBe(key);
  });
});

describe('withRelativeMatch', () => {
  it('scales each match to the best of its answer and keeps unknown ones', () => {
    expect(
      withRelativeMatch([{ match: 0.5 }, { match: 0.25 }, {}]).map(
        (song) => song.relativeMatch,
      ),
    ).toEqual([1, 0.5, undefined]);
  });
});

describe('similarTrackQueues', () => {
  const song = (name: string, relativeMatch?: number) => ({
    name,
    artistName: 'Artist',
    relativeMatch,
  });

  it('leaves a single answer as its only queue', () => {
    expect(similarTrackQueues([[song('A', 1)]])).toEqual([[song('A', 1)]]);
  });

  it('shares only songs that two answers match above the tail', () => {
    const [shared] = similarTrackQueues([
      [song('Both', 1), song('Faint', 0.5), song('Unranked'), song('Twice', 1)],
      [song('Both', 0.3), song('Faint', 0.009), song('Unranked')],
      [song('Alone', 1)],
    ]);

    expect(names(shared)).toEqual(['Both']);
  });
});

describe('orderSimilarSongQueue', () => {
  it('moves weak matches to the end without dropping any', () => {
    const queue = [
      {
        name: 'Weak hit',
        artistName: 'A',
        playcount: 900,
        relativeMatch: 0.001,
      },
      { name: 'Unranked', artistName: 'B', playcount: 500 },
      { name: 'Close', artistName: 'C', playcount: 100, relativeMatch: 0.01 },
    ];

    const ordered = orderSimilarSongQueue(
      queue,
      PopularityMode.POPULAR,
      3,
      () => 0,
    );

    expect(names(ordered)).toEqual(['Unranked', 'Close', 'Weak hit']);
  });
});

describe('seedArtistSongQueues', () => {
  it('queues each song once under its seed artist, at its strongest match', () => {
    const queues = seedArtistSongQueues(
      [
        [{ name: 'Duet', artistName: 'Sade', relativeMatch: 0.001 }],
        [
          { name: 'Duet', artistName: 'Sade', relativeMatch: 0.4 },
          { name: 'Solo', artistName: 'Maxwell feat. Sade' },
        ],
      ],
      [
        { id: 'sade', name: 'Sade' },
        { id: 'maxwell', name: 'Maxwell' },
      ],
    );

    expect(queues.map(names)).toEqual([['Duet'], ['Solo']]);
    expect(queues[0][0]).toMatchObject({
      seedArtistId: 'sade',
      relativeMatch: 0.4,
    });
  });
});
