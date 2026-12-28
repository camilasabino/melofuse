import { Logger } from '@nestjs/common';
import { Artist } from '@/domain/artist/artist.entity';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import type {
  CatalogLookup,
  CatalogProviderFactoryPort,
} from '@/domain/repositories/catalog-provider.port';
import type { UsageStatsRepositoryPort } from '@/domain/repositories/usage-stats.repository.port';
import { ArtistId } from '@/domain/value-objects/artist-id.vo';
import { GetStatsArtistImagesUseCase } from './get-stats-artist-images.use-case';

const artist = (id: string, extra: { imageUrl?: string } = {}) =>
  Artist.create({
    id: ArtistId.create(id),
    name: id,
    imageUrl: `https://i.scdn.co/image/${id}`,
    externalUrl: `https://open.spotify.com/artist/${id}`,
    ...extra,
  });

function useCaseFor(ids: string[], lookup: Partial<CatalogLookup<Artist>>) {
  const listRanking = jest.fn().mockResolvedValue({
    items: ids.map((seedKey) => ({ seedKey })),
    total: ids.length,
  });
  const lookupArtists = jest
    .fn()
    .mockResolvedValue({ found: new Map(), failed: new Map(), ...lookup });
  const useCase = new GetStatsArtistImagesUseCase(
    { listRanking } as unknown as UsageStatsRepositoryPort,
    {
      forMarket: () => ({ lookupArtists }),
    } as unknown as CatalogProviderFactoryPort,
  );
  return { useCase, listRanking, lookupArtists };
}

describe('GetStatsArtistImagesUseCase', () => {
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  it('asks once for the artists of the requested page', async () => {
    const { useCase, listRanking, lookupArtists } = useCaseFor(['k', 'l'], {
      found: new Map([
        ['k', artist('k')],
        ['l', artist('l')],
      ]),
    });

    await expect(useCase.execute('user-1', 10)).resolves.toEqual({
      images: {
        k: 'https://i.scdn.co/image/k',
        l: 'https://i.scdn.co/image/l',
      },
      urls: {
        k: 'https://open.spotify.com/artist/k',
        l: 'https://open.spotify.com/artist/l',
      },
    });
    expect(listRanking).toHaveBeenCalledWith('user-1', 'artist', {
      offset: 10,
      limit: 10,
    });
    expect(lookupArtists.mock.calls).toEqual([[['k', 'l']]]);
  });

  it('keeps the profile link of an artist without an image', async () => {
    const { useCase } = useCaseFor(['a'], {
      found: new Map([['a', artist('a', { imageUrl: undefined })]]),
    });

    await expect(useCase.execute('user-1', 0)).resolves.toEqual({
      images: {},
      urls: { a: 'https://open.spotify.com/artist/a' },
    });
  });

  it('files an artist that now has another id under the ranked one', async () => {
    const { useCase } = useCaseFor(['old'], {
      found: new Map([['old', artist('new')]]),
    });

    await expect(useCase.execute('user-1', 0)).resolves.toEqual({
      images: { old: 'https://i.scdn.co/image/new' },
      urls: { old: 'https://open.spotify.com/artist/new' },
    });
  });

  it('answers with the artists it could read', async () => {
    const { useCase } = useCaseFor(['a', 'gone', 'limited'], {
      found: new Map([['a', artist('a')]]),
      failed: new Map([
        ['limited', new BusinessRuleError('slow down', 'SPOTIFY_RATE_LIMITED')],
      ]),
    });

    await expect(useCase.execute('user-1', 0)).resolves.toEqual({
      images: { a: 'https://i.scdn.co/image/a' },
      urls: { a: 'https://open.spotify.com/artist/a' },
    });
  });
});
