import {
  discoverArtistSeeds,
  discoverTrackSeeds,
  type PlaylistGeneration,
  type PlaylistSeedDto,
} from '@melofuse/contracts';
import type { SeedUsageInput } from '@/domain/repositories/usage-stats.repository.port';

export interface UsageRecord {
  kind: 'artist' | 'genre';
  seeds: SeedUsageInput[];
}

export interface UsagePlaylist {
  generation: PlaylistGeneration;
  seeds: readonly PlaylistSeedDto[];
}

export function usageRecordFor(generated: UsagePlaylist): UsageRecord {
  const { generation } = generated;
  switch (generation.kind) {
    case 'artist_mix':
      return {
        kind: 'artist',
        seeds: generation.seeds.map((seed) => ({
          kind: 'artist',
          seedKey: seed.id,
          name: seed.name,
        })),
      };
    case 'discover_artist':
      return {
        kind: 'artist',
        seeds: discoverArtistSeeds(generation).map((seed) => ({
          kind: 'artist',
          seedKey: seed.id,
          name: seed.name,
        })),
      };
    case 'discover_track': {
      const artistNames = new Map(
        discoverTrackSeeds(generation).map((seed) => [
          seed.artistId,
          seed.artistName,
        ]),
      );
      return {
        kind: 'artist',
        seeds: [...artistNames].map(([seedKey, name]) => ({
          kind: 'artist',
          seedKey,
          name,
        })),
      };
    }
    case 'genre_mix':
      return {
        kind: 'genre',
        seeds: generated.seeds.flatMap((seed) =>
          seed.type === 'genre'
            ? [
                {
                  kind: 'genre' as const,
                  seedKey: seed.id,
                  name: seed.name,
                },
              ]
            : [],
        ),
      };
  }
}
