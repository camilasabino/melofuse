import { Logger } from '@nestjs/common';
import { Artist } from '@/domain/artist/artist.entity';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import { CatalogUnavailableError } from '@/domain/errors/catalog-unavailable.error';
import { InvalidProviderResponseError } from '@/domain/errors/invalid-provider-response.error';
import type {
  CatalogLookup,
  CatalogProviderPort,
} from '@/domain/repositories/catalog-provider.port';
import { Track } from '@/domain/track/track.entity';
import { ArtistId } from '@/domain/value-objects/artist-id.vo';
import { TrackId } from '@/domain/value-objects/track-id.vo';
import { LookupRecipeArtworkUseCase } from './lookup-recipe-artwork.use-case';

const imageOf = (id: string) => `https://i.scdn.co/image/${id}`;

const artist = (id: string, imageUrl: string | undefined = imageOf(id)) =>
  Artist.create({ id: ArtistId.create(id), name: id, imageUrl });

const track = (id: string) =>
  Track.create({
    id: TrackId.create(id),
    name: id,
    artistId: ArtistId.create('artist'),
    artistName: 'Artist',
    durationMs: 1_000,
    popularity: null,
    uri: `spotify:track:${id}`,
    albumImageUrl: imageOf(id),
  });

function catalogFor(
  artists: Partial<CatalogLookup<Artist>> = {},
  tracks: Partial<CatalogLookup<Track>> = {},
) {
  const nothing = { found: new Map(), failed: new Map() };
  const catalog = {
    lookupArtists: jest.fn().mockResolvedValue({ ...nothing, ...artists }),
    lookupTracks: jest.fn().mockResolvedValue({ ...nothing, ...tracks }),
  };
  const forMarket = jest.fn(() => catalog as unknown as CatalogProviderPort);
  return {
    ...catalog,
    forMarket,
    useCase: new LookupRecipeArtworkUseCase({ forMarket }),
  };
}

describe('LookupRecipeArtworkUseCase', () => {
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  it('does not open the catalog when nothing is selected', async () => {
    const { useCase, forMarket } = catalogFor();

    await expect(
      useCase.execute({ artistIds: [], trackIds: [] }),
    ).resolves.toEqual({ artists: {}, tracks: {} });
    expect(forMarket).not.toHaveBeenCalled();
  });

  it('asks once for all the selected artists', async () => {
    const { useCase, lookupArtists, lookupTracks } = catalogFor({
      found: new Map([
        ['sade', artist('sade')],
        ['prince', artist('prince')],
      ]),
    });

    await expect(
      useCase.execute({ artistIds: ['sade', 'prince'], trackIds: [] }),
    ).resolves.toEqual({
      artists: { sade: imageOf('sade'), prince: imageOf('prince') },
      tracks: {},
    });
    expect(lookupArtists.mock.calls).toEqual([[['sade', 'prince']]]);
    expect(lookupTracks).not.toHaveBeenCalled();
  });

  it('files the artwork of a relinked track under the selected id', async () => {
    const { useCase, lookupArtists, lookupTracks } = catalogFor(
      {},
      { found: new Map([['selected', track('relinked')]]) },
    );

    await expect(
      useCase.execute({ artistIds: [], trackIds: ['selected'] }),
    ).resolves.toEqual({
      artists: {},
      tracks: { selected: imageOf('relinked') },
    });
    expect(lookupArtists).not.toHaveBeenCalled();
    expect(lookupTracks.mock.calls).toEqual([[['selected']]]);
  });

  it('omits artwork that is missing or not an https url and keeps going', async () => {
    const { useCase } = catalogFor(
      {
        found: new Map([
          ['http', artist('http', 'http://images.example/http')],
          ['plain', artist('plain', '')],
          ['sade', artist('sade')],
        ]),
        failed: new Map([
          ['broken', new InvalidProviderResponseError('getArtists')],
        ]),
      },
      { found: new Map([['track-1', track('track-1')]]) },
    );

    await expect(
      useCase.execute({
        artistIds: ['gone', 'broken', 'plain', 'http', 'sade'],
        trackIds: ['track-1'],
      }),
    ).resolves.toEqual({
      artists: { sade: imageOf('sade') },
      tracks: { 'track-1': imageOf('track-1') },
    });
  });

  it.each([
    ['rate limit', new BusinessRuleError('slow down', 'SPOTIFY_RATE_LIMITED')],
    ['quota', new BusinessRuleError('quota', 'SPOTIFY_QUOTA_EXCEEDED')],
    ['outage', new CatalogUnavailableError()],
  ])(
    'keeps the artists read before a %s and does not ask for the songs',
    async (_case, failure) => {
      const { useCase, lookupTracks } = catalogFor({
        found: new Map([['sade', artist('sade')]]),
        failed: new Map([['prince', failure]]),
      });

      await expect(
        useCase.execute({
          artistIds: ['sade', 'prince'],
          trackIds: ['track-1'],
        }),
      ).resolves.toEqual({ artists: { sade: imageOf('sade') }, tracks: {} });
      expect(lookupTracks).not.toHaveBeenCalled();
    },
  );
});
