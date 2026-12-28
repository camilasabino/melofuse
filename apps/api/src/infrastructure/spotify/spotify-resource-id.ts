import { Logger } from '@nestjs/common';
import { currentRequestId } from '@/application/services/request-correlation';
import { SpotifyProviderError } from '@/domain/errors/spotify-provider.error';
import { isPathSafeCatalogId } from '@/domain/value-objects/catalog-id';

const logger = new Logger('SpotifyResourceId');

export function assertSpotifyResourceId(operation: string, id: string): void {
  if (isPathSafeCatalogId(id)) {
    return;
  }

  logger.warn(
    JSON.stringify({
      event: 'spotify_id_rejected',
      operation,
      requestId: currentRequestId(),
    }),
  );
  throw new SpotifyProviderError('SPOTIFY_REQUEST_REJECTED', {
    operation,
    category: 'rejected',
    status: null,
  });
}
