import { Logger } from '@nestjs/common';
import { runCancellable } from '@/application/services/generation-cancellation';
import { GenerationCancelledError } from '@/domain/errors/generation-cancelled.error';
import { InvalidProviderResponseError } from '@/domain/errors/invalid-provider-response.error';
import {
  createFakeSpotifyCatalog,
  spotifyArtist,
  spotifyTrack,
  type FakeSpotifyCatalog,
} from './spotify-catalog.fake.testing';

const artists = Array.from({ length: 120 }, (_, index) =>
  spotifyArtist(`Artist ${index}`),
);
const tracks = Array.from({ length: 6 }, (_, index) =>
  spotifyTrack(`Song ${index}`, [artists[index]]),
);
const [a, b, c, d] = artists.map(({ id }) => id);
const [t1, t2, t3] = tracks.map(({ id }) => id);

const catalog = () => createFakeSpotifyCatalog({ artists, tracks });

const keys = (found: ReadonlyMap<string, unknown>) => [...found.keys()].sort();
const sorted = (...ids: string[]) => ids.sort();
const failure = (status: number) => ({
  status,
  body: { error: { status, message: 'simulated' } },
});
const isBatch = ({ params }: { params: Record<string, unknown> }) =>
  params.ids !== undefined;

const artistsReply = (spotify: FakeSpotifyCatalog, count: number) => ({
  body: { artists: artists.slice(0, count).map(spotify.artistJson) },
});

describe('lookups by id', () => {
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  describe('requests', () => {
    it('never names more than 50 ids in one request', async () => {
      const spotify = catalog();
      const ids = artists.map(({ id }) => id);

      const { found, failed } = await spotify.catalog.lookupArtists(ids);

      expect(
        spotify.calls.map((call) => String(call.params.ids).split(',').length),
      ).toEqual([50, 50, 20]);
      expect(keys(found)).toEqual(sorted(...ids));
      expect(failed.size).toBe(0);
      expect(spotify.violations).toEqual([]);
    });

    it('asks only for what the cache does not have, each id once', async () => {
      const spotify = catalog();
      await spotify.catalog.lookupArtists([a, b]);

      const { found } = await spotify.catalog.lookupArtists([c, a, d, c, b]);

      expect(keys(found)).toEqual(sorted(a, b, c, d));
      expect(spotify.requests).toEqual([
        `artists:${a},${b}`,
        `artists:${c},${d}`,
      ]);
    });

    it('keeps the single endpoint for one missing id', async () => {
      const spotify = catalog();
      await spotify.catalog.lookupTracks([t1, t2]);

      await spotify.catalog.lookupTracks([t1, t2, t3]);

      expect(spotify.calls.at(-1)?.path).toBe(`/tracks/${t3}`);
    });

    it('sends the market with a batch of tracks and caches it apart', async () => {
      const spotify = catalog();

      await spotify.catalog.lookupTracks([t1, t2]);

      expect(spotify.calls[0].params).toEqual({
        ids: `${t1},${t2}`,
        market: 'GB',
      });
      expect(spotify.cacheKeys().sort()).toEqual(
        sorted(`spotify:track:GB:${t1}`, `spotify:track:GB:${t2}`),
      );
    });

    it('shares the reads two overlapping lookups have in common', async () => {
      const spotify = catalog();

      const [first, second] = await Promise.all([
        spotify.catalog.lookupArtists([a, b, c]),
        spotify.catalog.lookupArtists([b, c, d]),
      ]);

      expect(keys(first.found)).toEqual(sorted(a, b, c));
      expect(keys(second.found)).toEqual(sorted(b, c, d));
      expect(spotify.requests).toEqual([
        `artists:${a},${b},${c}`,
        `artists:${d}`,
      ]);
    });
  });

  describe('answers', () => {
    it('keeps the order and the duplicates of the ids asked for', async () => {
      const spotify = catalog();

      const read = await spotify.catalog.getArtistsByIds([c, a, c, b]);

      expect(read.map((artist) => artist.id.getValue())).toEqual([c, a, c, b]);
      expect(spotify.requests).toEqual([`artists:${c},${a},${b}`]);
    });

    it('leaves out an id that does not exist without failing it', async () => {
      const spotify = catalog();

      const { found, failed } = await spotify.catalog.lookupArtists([
        a,
        'gone',
        b,
      ]);

      expect(keys(found)).toEqual(sorted(a, b));
      expect(failed.size).toBe(0);
      expect(spotify.requests).toHaveLength(1);
    });

    it('files a relinked track under the id asked for and remembers it', async () => {
      const spotify = catalog();
      spotify.on(`tracks:${t1},${t2}`, {
        body: { tracks: [tracks[2], tracks[1]].map(spotify.trackJson) },
      });

      const { found } = await spotify.catalog.lookupTracks([t1, t2]);
      const again = await spotify.catalog.lookupTracks([t1, t2, t3]);

      expect(found.get(t1)?.id.getValue()).toBe(t3);
      expect(found.get(t2)?.id.getValue()).toBe(t2);
      expect(again.found.get(t1)?.id.getValue()).toBe(t3);
      expect(spotify.requests).toHaveLength(1);
    });

    it('fails only the unreadable item and does not cache it', async () => {
      const spotify = catalog();
      spotify.on(`artists:${a},${b}`, {
        body: { artists: [spotify.artistJson(artists[0]), { id: b }] },
      });

      const { found, failed } = await spotify.catalog.lookupArtists([a, b]);

      expect(keys(found)).toEqual([a]);
      expect(failed.get(b)).toBeInstanceOf(InvalidProviderResponseError);
      expect(spotify.cacheKeys()).toEqual([`spotify:artist:${a}`]);
    });

    it.each([
      ['with fewer items than ids', 2],
      ['with more items than ids', 4],
    ])('trusts no slot of an answer %s', async (_case, count) => {
      const spotify = catalog();
      spotify.on(isBatch, artistsReply(spotify, count));

      const { found, failed } = await spotify.catalog.lookupArtists([a, b, c]);

      expect(found.size).toBe(0);
      expect(keys(failed)).toEqual(sorted(a, b, c));
      expect(spotify.requests).toHaveLength(1);
      expect(spotify.cacheKeys()).toEqual([]);
    });

    it('fails a strict read when one artist cannot be read', async () => {
      const spotify = catalog();
      spotify.on(`artists:${a},${b}`, {
        body: { artists: [spotify.artistJson(artists[0]), { id: b }] },
      });

      await expect(
        spotify.catalog.getArtistsByIds([a, b]),
      ).rejects.toBeInstanceOf(InvalidProviderResponseError);
    });
  });

  describe('a strict read', () => {
    const rejected = {
      code: 'SPOTIFY_REQUEST_REJECTED',
      failure: { operation: 'getArtist', category: 'rejected', status: 404 },
    };

    it.each([
      ['alone', ['gone']],
      ['in a batch', [a, 'gone', b]],
    ])('rejects a missing artist asked for %s', async (_case, ids) => {
      const spotify = catalog();

      await expect(spotify.catalog.getArtistsByIds(ids)).rejects.toMatchObject(
        rejected,
      );
      expect(spotify.requests).toHaveLength(1);
    });

    it('rejects a missing artist found by reading one by one', async () => {
      const spotify = catalog();
      spotify.on(isBatch, failure(400));

      await expect(
        spotify.catalog.getArtistsByIds([a, 'gone']),
      ).rejects.toMatchObject(rejected);
    });

    it('leaves it out only for a caller that asks to', async () => {
      const spotify = catalog();

      const read = await spotify.catalog.getArtistsByIds([a, 'gone', b], {
        omitAbsent: true,
      });

      expect(read.map((artist) => artist.id.getValue())).toEqual([a, b]);
    });
  });

  describe('a rejected batch', () => {
    it('is read one by one, once, so a bad id costs only itself', async () => {
      const spotify = catalog();
      spotify.on(isBatch, failure(400));
      spotify.on(`artists:${b}`, failure(400));

      const { found, failed } = await spotify.catalog.lookupArtists([
        a,
        b,
        'gone',
        c,
      ]);

      expect(keys(found)).toEqual(sorted(a, c));
      expect(keys(failed)).toEqual([b]);
      expect(failed.get(b)).toMatchObject({
        code: 'SPOTIFY_REQUEST_REJECTED',
        failure: { status: 400 },
      });
      expect(spotify.requests).toEqual([
        `artists:${a},${b},gone,${c}`,
        `artists:${a}`,
        `artists:${b}`,
        'artists:gone',
        `artists:${c}`,
      ]);
    });

    it.each([
      ['a rate limit', 429, 0],
      ['an outage', 503, 1],
      ['a forbidden request', 403, 0],
    ])(
      'stops reading one by one at %s and keeps what it has',
      async (_case, status, retries) => {
        const spotify = catalog();
        spotify.on(isBatch, failure(400));
        spotify.on(`artists:${b}`, failure(status));

        const { found, failed } = await spotify.catalog.lookupArtists([
          a,
          b,
          c,
          d,
        ]);

        expect(keys(found)).toEqual([a]);
        expect(keys(failed)).toEqual(sorted(b, c, d));
        expect(spotify.requests).toHaveLength(3 + retries);
      },
    );
  });

  it.each([
    ['a rate limit', 429, 1],
    ['an outage, after its one retry', 503, 2],
    ['a forbidden request', 403, 1],
    ['a rejected token, after renewing it once', 401, 2],
    ['a missing endpoint', 404, 1],
  ])(
    'answers from the cache and sends nothing else after %s',
    async (_case, status, requests) => {
      const spotify = catalog();
      await spotify.catalog.lookupArtists([a]);
      spotify.calls.length = 0;
      spotify.on(isBatch, failure(status));

      const { found, failed } = await spotify.catalog.lookupArtists([b, a, c]);

      expect(keys(found)).toEqual([a]);
      expect(keys(failed)).toEqual(sorted(b, c));
      expect(spotify.requests).toEqual(
        Array(requests).fill(`artists:${b},${c}`),
      );
    },
  );

  it('does not send the next batch once one was rate limited', async () => {
    const spotify = catalog();
    spotify.on(isBatch, failure(429));

    const { failed } = await spotify.catalog.lookupArtists(
      artists.map(({ id }) => id),
    );

    expect(spotify.requests).toHaveLength(1);
    expect(failed.size).toBe(artists.length);
  });

  describe('a quota error under concurrency', () => {
    const quota = { code: 'SPOTIFY_QUOTA_EXCEEDED' };
    const exceeded = {
      status: 429,
      body: { error: { status: 429, reason: 'QUOTA_EXCEEDED' } },
    };

    it('reaches every reader of the batch, which is sent once', async () => {
      const spotify = catalog();
      spotify.on(isBatch, exceeded);

      const reads = await Promise.all([
        spotify.catalog.lookupArtists([a, b, c]),
        spotify.catalog.lookupArtists([b, c]),
      ]);

      expect(reads[0].failed.get(a)).toMatchObject(quota);
      expect(reads[1].failed.get(c)).toMatchObject(quota);
      expect(spotify.requests).toEqual([`artists:${a},${b},${c}`]);
    });

    it('reaches the other reader when the one that started it cancels', async () => {
      const spotify = catalog();
      const generation = new AbortController();
      spotify.on(() => {
        generation.abort();
        return false;
      }, {});
      spotify.on(isBatch, exceeded);

      const cancelled = runCancellable(generation.signal, () =>
        spotify.catalog.lookupArtists([a, b, c]),
      );
      const page = spotify.catalog.lookupArtists([b, c]);

      await expect(cancelled).rejects.toThrow(GenerationCancelledError);
      expect((await page).failed.get(b)).toMatchObject(quota);
      expect(spotify.requests).toHaveLength(1);
    });

    it('stops a fallback another reader keeps alive', async () => {
      const spotify = catalog();
      const generation = new AbortController();
      spotify.on(isBatch, failure(400));
      spotify.on(({ path }) => {
        if (path === `/artists/${a}`) {
          generation.abort();
        }
        return false;
      }, {});
      spotify.on(`artists:${b}`, exceeded);

      const cancelled = runCancellable(generation.signal, () =>
        spotify.catalog.lookupArtists([a, b, c]),
      );
      const page = spotify.catalog.lookupArtists([b, c]);

      await expect(cancelled).rejects.toThrow(GenerationCancelledError);
      const { failed } = await page;
      expect(failed.get(b)).toMatchObject(quota);
      expect(failed.get(c)).toMatchObject(quota);
      expect(spotify.requests).toEqual([
        `artists:${a},${b},${c}`,
        `artists:${a}`,
        `artists:${b}`,
      ]);
    });
  });

  describe('cancellation', () => {
    it('leaves the batch to the other reader', async () => {
      const spotify = catalog();
      const generation = new AbortController();
      spotify.on(() => {
        generation.abort();
        return false;
      }, {});

      const cancelled = runCancellable(generation.signal, () =>
        spotify.catalog.lookupArtists([a, b, c]),
      );
      const page = spotify.catalog.lookupArtists([b, c]);

      await expect(cancelled).rejects.toThrow(GenerationCancelledError);
      expect(keys((await page).found)).toEqual(sorted(b, c));
      expect(spotify.requests).toEqual([`artists:${a},${b},${c}`]);
    });

    it('stops reading one by one once nobody is waiting', async () => {
      const spotify = catalog();
      const generation = new AbortController();
      spotify.on(isBatch, failure(400));
      spotify.on(({ path }) => {
        if (path === `/artists/${a}`) {
          generation.abort();
        }
        return false;
      }, {});

      await expect(
        runCancellable(generation.signal, () =>
          spotify.catalog.lookupArtists([a, b, c]),
        ),
      ).rejects.toThrow(GenerationCancelledError);

      expect(spotify.requests).toEqual([
        `artists:${a},${b},${c}`,
        `artists:${a}`,
      ]);
    });

    it('reports a cancellation instead of a partial answer', async () => {
      const spotify = catalog();
      await spotify.catalog.lookupArtists([a]);
      const generation = new AbortController();
      generation.abort();

      await expect(
        runCancellable(generation.signal, () =>
          spotify.catalog.lookupArtists([a, b, c]),
        ),
      ).rejects.toThrow(GenerationCancelledError);
      expect(spotify.requests).toHaveLength(1);
    });
  });
});
