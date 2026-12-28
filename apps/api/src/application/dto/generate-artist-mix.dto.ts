import {
  ArtistMixRequestSchema,
  ArtistSchema,
  PlaylistGenerationSchema,
  PlaylistSeedSchema,
} from '@melofuse/contracts';
import { z } from 'zod';
import { MAX_DISCOVER_ARTISTS, MAX_TRACKS } from '@/domain/constants';

// Also carries Discover's derived artists; the use case holds Mix to its own limit.
export const GenerateArtistMixSchema = ArtistMixRequestSchema.extend({
  artistIds: z.array(z.string().min(1)).min(1).max(MAX_DISCOVER_ARTISTS),
  artists: z.array(ArtistSchema).max(MAX_DISCOVER_ARTISTS).optional(),
  market: z.string().optional(),
  maxTracks: z.number().int().min(1).max(MAX_TRACKS).optional(),
  displaySeeds: z.array(PlaylistSeedSchema).optional(),
  generation: PlaylistGenerationSchema.optional(),
});

export type GenerateArtistMixDto = z.input<typeof GenerateArtistMixSchema>;
