import { randomBytes } from 'node:crypto';
import type {
  LatestSpotifyPreviewDto,
  PlaylistGeneration,
  PlaylistSeedDto,
  SpotifyPreviewInterruption,
  TrackDto,
} from '@melofuse/contracts';
import type { SpotifyDestination } from '@/domain/publication/spotify-destination';
import { SPOTIFY_PREVIEW_TTL_MS } from './spotify-preview.policy';

export const SPOTIFY_PREVIEW_RECORD_VERSION = 2;
export const INTERRUPTED_SPOTIFY_PREVIEW_RECORD_VERSION = 3;

const PREVIEW_ID_BYTES = 16;

export interface SpotifyPreviewPlaylist {
  name: string;
  description: string;
  generation: PlaylistGeneration;
  seeds: PlaylistSeedDto[];
  tracks: TrackDto[];
  coverArtwork?: { imageUrl: string; spotifyUrl: string };
}

export type SpotifyPreviewRequest = LatestSpotifyPreviewDto['request'];

interface SpotifyPreviewData {
  id: string;
  ownerUserId: string;
  playlist: SpotifyPreviewPlaylist;
  request?: SpotifyPreviewRequest;
  createdAt: string;
  expiresAt: string;
}

export type InterruptedSpotifyPreview = SpotifyPreviewData & {
  version: typeof INTERRUPTED_SPOTIFY_PREVIEW_RECORD_VERSION;
  interruption: SpotifyPreviewInterruption;
};

export type SpotifyPreview =
  | (SpotifyPreviewData & {
      version: typeof SPOTIFY_PREVIEW_RECORD_VERSION;
      interruption?: undefined;
    })
  | InterruptedSpotifyPreview;

export interface SpotifyPreviewDestinationRecord {
  version: typeof SPOTIFY_PREVIEW_RECORD_VERSION;
  previewId: string;
  ownerUserId: string;
  previewExpiresAt: string;
  destination: SpotifyDestination;
  updatedAt: string;
}

export function generatePreviewId(): string {
  return randomBytes(PREVIEW_ID_BYTES).toString('base64url');
}

export function createSpotifyPreview(
  input: {
    ownerUserId: string;
    playlist: SpotifyPreviewPlaylist;
    request?: SpotifyPreviewRequest;
    interruption?: SpotifyPreviewInterruption;
  },
  now: Date,
): SpotifyPreview {
  const preview = {
    id: generatePreviewId(),
    ownerUserId: input.ownerUserId,
    playlist: input.playlist,
    ...(input.request ? { request: input.request } : {}),
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SPOTIFY_PREVIEW_TTL_MS).toISOString(),
  };
  return input.interruption
    ? {
        ...preview,
        version: INTERRUPTED_SPOTIFY_PREVIEW_RECORD_VERSION,
        interruption: input.interruption,
      }
    : { ...preview, version: SPOTIFY_PREVIEW_RECORD_VERSION };
}

export function isReadableBy(
  record: { ownerUserId: string },
  userId: string,
): boolean {
  return record.ownerUserId === userId;
}

export function isPreviewLive(preview: SpotifyPreview, now: Date): boolean {
  return Date.parse(preview.expiresAt) > now.getTime();
}

export function destinationRecordFor(
  preview: Pick<SpotifyPreview, 'id' | 'ownerUserId' | 'expiresAt'>,
  destination: SpotifyDestination,
  now: Date,
): SpotifyPreviewDestinationRecord {
  return {
    version: SPOTIFY_PREVIEW_RECORD_VERSION,
    previewId: preview.id,
    ownerUserId: preview.ownerUserId,
    previewExpiresAt: preview.expiresAt,
    destination,
    updatedAt: now.toISOString(),
  };
}

export function withDestination(
  record: SpotifyPreviewDestinationRecord,
  destination: SpotifyDestination,
  now: Date,
): SpotifyPreviewDestinationRecord {
  return { ...record, destination, updatedAt: now.toISOString() };
}
