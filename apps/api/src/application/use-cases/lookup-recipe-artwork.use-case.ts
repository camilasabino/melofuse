import { Inject, Injectable, Logger } from '@nestjs/common';
import type { RecipeArtwork, RecipeArtworkRequest } from '@melofuse/contracts';
import { isFatalCatalogError } from '@/domain/genre/catalog-resolve';
import {
  CATALOG_PROVIDER_FACTORY,
  type CatalogLookup,
  type CatalogProviderFactoryPort,
} from '@/domain/repositories/catalog-provider.port';

type ImageMap = Record<string, string>;

@Injectable()
export class LookupRecipeArtworkUseCase {
  private readonly logger = new Logger(LookupRecipeArtworkUseCase.name);

  constructor(
    @Inject(CATALOG_PROVIDER_FACTORY)
    private readonly catalogs: CatalogProviderFactoryPort,
  ) {}

  async execute(input: RecipeArtworkRequest): Promise<RecipeArtwork> {
    if (input.artistIds.length === 0 && input.trackIds.length === 0) {
      return { artists: {}, tracks: {} };
    }

    const catalog = this.catalogs.forMarket();
    const artists = await this.collect(
      input.artistIds,
      (ids) => catalog.lookupArtists(ids),
      (artist) => artist.imageUrl,
    );
    if (artists.stopped) {
      return { artists: artists.images, tracks: {} };
    }

    const tracks = await this.collect(
      input.trackIds,
      (ids) => catalog.lookupTracks(ids),
      (track) => track.albumImageUrl,
    );
    return { artists: artists.images, tracks: tracks.images };
  }

  private async collect<T>(
    ids: readonly string[],
    lookup: (ids: readonly string[]) => Promise<CatalogLookup<T>>,
    imageOf: (item: T) => string | undefined,
  ): Promise<{ images: ImageMap; stopped: boolean }> {
    if (ids.length === 0) {
      return { images: {}, stopped: false };
    }

    const { found, failed } = await lookup(ids);
    const failures = [...failed.values()];
    if (failures.length > 0) {
      this.logger.warn(
        `Recipe artwork lookup failed for ${failures.length} seed(s): ${failures[0].message}`,
      );
    }

    const images: ImageMap = {};
    for (const [id, item] of found) {
      const image = httpsImage(imageOf(item));
      if (image) {
        images[id] = image;
      }
    }
    return { images, stopped: failures.some(isFatalCatalogError) };
  }
}

function httpsImage(url: string | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed?.startsWith('https://')) {
    return null;
  }
  return trimmed;
}
