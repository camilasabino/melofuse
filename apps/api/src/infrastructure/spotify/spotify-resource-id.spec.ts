import { Logger } from '@nestjs/common';
import type { AxiosAdapter } from 'axios';
import { SpotifyProviderError } from '@/domain/errors/spotify-provider.error';
import type { SpotifyTokenService } from '@/infrastructure/auth/spotify-token.service';
import type { RedisCacheService } from '@/infrastructure/cache/redis-cache.service';
import { SpotifyApiClient } from './spotify-api.client';
import { SpotifyCatalogClient } from './spotify-catalog.client';
import { SpotifyPlaylistClient } from './spotify-playlist.client';
import { __resetSpotifyRateLimitForTests } from './spotify-rate-limit';

const INVALID_IDS = [
  '',
  ' ',
  '.',
  '..',
  '../me',
  'abc/../../me',
  '..\\me',
  '%2e%2e/me',
  '.\t./me',
  'abc/items',
  'abc?market=US',
  'abc#fragment',
  'abc,spotify:playlist:other',
  'pending:someone',
];

function createSpotify() {
  const sent: string[] = [];
  const adapter: AxiosAdapter = (config) => {
    sent.push(`${config.method?.toUpperCase()} ${config.url}`);
    return Promise.resolve({
      data: { id: 'abc123' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
  };
  const userToken = jest.fn(() => Promise.resolve('user-token'));
  const appToken = jest.fn(() => Promise.resolve('app-token'));
  const readCache = jest.fn(() => Promise.resolve(null));
  const api = new SpotifyApiClient(
    { getValidAccessToken: userToken } as unknown as SpotifyTokenService,
    { adapter },
  );
  return {
    sent,
    userToken,
    appToken,
    readCache,
    playlists: new SpotifyPlaylistClient('user-1', api),
    catalog: new SpotifyCatalogClient(
      api,
      { getAccessToken: appToken, invalidate: jest.fn() },
      'AR',
      { getJson: readCache } as unknown as RedisCacheService,
    ),
  };
}

type Spotify = ReturnType<typeof createSpotify>;

const OPERATIONS: Array<{
  operation: string;
  run: (spotify: Spotify, id: string) => Promise<unknown>;
}> = [
  {
    operation: 'addTracksToPlaylist',
    run: ({ playlists }, id) =>
      playlists.addTracksToPlaylist(id, ['spotify:track:abc123']),
  },
  {
    operation: 'uploadPlaylistCover',
    run: ({ playlists }, id) => playlists.uploadPlaylistCover(id, 'aW1hZ2U='),
  },
  {
    operation: 'removeFromLibrary',
    run: ({ playlists }, id) => playlists.removeFromLibrary(id),
  },
  {
    operation: 'readPlaylistPresence',
    run: ({ playlists }, id) => playlists.readPlaylistPresence(id),
  },
  {
    operation: 'getArtist',
    run: ({ catalog }, id) => catalog.getArtistsByIds(['abc123', id]),
  },
];

describe('Spotify resource ids', () => {
  beforeEach(() => {
    __resetSpotifyRateLimitForTests();
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });

  afterEach(() => jest.restoreAllMocks());

  describe.each(OPERATIONS)('$operation', ({ operation, run }) => {
    it.each(INVALID_IDS)(
      'rejects %j before any external request',
      async (id) => {
        const spotify = createSpotify();

        const rejection = run(spotify, id);

        await expect(rejection).rejects.toBeInstanceOf(SpotifyProviderError);
        await expect(rejection).rejects.toMatchObject({
          code: 'SPOTIFY_REQUEST_REJECTED',
          failure: { operation, category: 'rejected', status: null },
        });
        expect(spotify.sent).toEqual([]);
        expect(spotify.userToken).not.toHaveBeenCalled();
        expect(spotify.appToken).not.toHaveBeenCalled();
        expect(spotify.readCache).not.toHaveBeenCalled();
      },
    );
  });

  it.each(INVALID_IDS)(
    'keeps %j out of a lookup without losing the valid ids',
    async (id) => {
      const spotify = createSpotify();

      const artists = await spotify.catalog.lookupArtists([id]);
      const tracks = await spotify.catalog.lookupTracks([id, 'abc123']);

      expect(spotify.sent).toEqual(['GET /tracks/abc123']);
      expect(spotify.readCache).toHaveBeenCalledTimes(1);
      expect(artists.failed.get(id)).toMatchObject({
        code: 'SPOTIFY_REQUEST_REJECTED',
        failure: { operation: 'getArtist', status: null },
      });
      expect(tracks.failed.get(id)).toMatchObject({
        code: 'SPOTIFY_REQUEST_REJECTED',
        failure: { operation: 'getTrack', status: null },
      });
    },
  );

  it.each([
    ['addTracksToPlaylist', 'POST /playlists/abc123/items'],
    ['uploadPlaylistCover', 'PUT /playlists/abc123/images'],
    ['removeFromLibrary', 'DELETE /me/library'],
    ['readPlaylistPresence', 'GET /playlists/abc123'],
  ])('sends %s for a valid id', async (operation, request) => {
    const spotify = createSpotify();

    await OPERATIONS.find((entry) => entry.operation === operation)?.run(
      spotify,
      'abc123',
    );

    expect(spotify.sent).toEqual([request]);
    expect(spotify.userToken).toHaveBeenCalled();
  });

  it('never logs the rejected value', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn');
    const { playlists } = createSpotify();

    await expect(
      playlists.removeFromLibrary('../private-value'),
    ).rejects.toBeInstanceOf(SpotifyProviderError);

    expect(warn).toHaveBeenCalledWith(
      JSON.stringify({
        event: 'spotify_id_rejected',
        operation: 'removeFromLibrary',
        requestId: null,
      }),
    );
    expect(JSON.stringify(warn.mock.calls)).not.toContain('private-value');
  });
});
