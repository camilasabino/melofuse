import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  SPOTIFY_PREVIEW_RECORD_VERSION,
  INTERRUPTED_SPOTIFY_PREVIEW_RECORD_VERSION,
  type SpotifyPreview,
  type SpotifyPreviewDestinationRecord,
} from '@/domain/preview/spotify-preview';
import { assertOutcomeOutlivesPreview } from '@/domain/preview/spotify-preview.policy';
import type { SpotifyPreviewRepositoryPort } from '@/domain/repositories/spotify-preview.repository.port';
import {
  RedisCacheService,
  type CacheWriteOptions,
} from '@/infrastructure/cache/redis-cache.service';

export const PREVIEW_KEY_PREFIX = 'melofuse:preview:spotify:v1';
const LATEST_KEY_PREFIX = 'melofuse:preview:latest';
const DESTINATION_KEY_SUFFIX = 'destination';
const CLAIM_KEY_SUFFIX = 'claim';
const STAGED_PREVIEW_RECORD_VERSION = 0;
const COORDINATED: CacheWriteOptions = { coordination: true };

@Injectable()
export class RedisSpotifyPreviewRepository implements SpotifyPreviewRepositoryPort {
  constructor(private readonly cache: RedisCacheService) {
    assertOutcomeOutlivesPreview();
  }

  create(preview: SpotifyPreview, ttlMs: number): Promise<void> {
    return this.cache.setJson(previewKey(preview.id), preview, ttlMs, {
      ...COORDINATED,
      owner: preview.ownerUserId,
    });
  }

  stage(preview: SpotifyPreview, ttlMs: number): Promise<void> {
    return this.cache.setJson(
      previewKey(preview.id),
      { ...preview, version: STAGED_PREVIEW_RECORD_VERSION, stage: 'pending' },
      ttlMs,
      {
        ...COORDINATED,
        owner: preview.ownerUserId,
      },
    );
  }

  completeStaged(preview: SpotifyPreview, ttlMs: number): Promise<boolean> {
    return this.cache.setJsonIfFields(
      previewKey(preview.id),
      preview,
      ttlMs,
      { stage: 'pending' },
      COORDINATED,
    );
  }

  async find(previewId: string): Promise<SpotifyPreview | null> {
    const preview = await this.cache.getJson<
      SpotifyPreview & { stage?: 'pending' }
    >(previewKey(previewId), COORDINATED);
    if (preview?.stage === 'pending') {
      return null;
    }
    return preview?.version === SPOTIFY_PREVIEW_RECORD_VERSION ||
      preview?.version === INTERRUPTED_SPOTIFY_PREVIEW_RECORD_VERSION
      ? preview
      : null;
  }

  markLatest(preview: SpotifyPreview, ttlMs: number): Promise<void> {
    return this.cache.setJson(
      latestKey(preview.ownerUserId),
      preview.id,
      ttlMs,
      { ...COORDINATED, owner: preview.ownerUserId },
    );
  }

  findLatestId(ownerUserId: string): Promise<string | null> {
    return this.cache.getJson<string>(latestKey(ownerUserId), COORDINATED);
  }

  async findDestination(
    previewId: string,
  ): Promise<SpotifyPreviewDestinationRecord | null> {
    const record = await this.cache.getJson<SpotifyPreviewDestinationRecord>(
      destinationKey(previewId),
      COORDINATED,
    );
    return record?.version === SPOTIFY_PREVIEW_RECORD_VERSION ? record : null;
  }

  createDestinationIfAbsent(
    record: SpotifyPreviewDestinationRecord,
    ttlMs: number,
  ): Promise<boolean> {
    return this.cache.setIfAbsent(
      destinationKey(record.previewId),
      JSON.stringify(record),
      ttlMs,
      { ...COORDINATED, owner: record.ownerUserId },
    );
  }

  saveDestinationOutcome(
    record: SpotifyPreviewDestinationRecord,
    attemptId: string,
    ttlMs: number,
  ): Promise<boolean> {
    return this.cache.setJsonIfFields(
      destinationKey(record.previewId),
      record,
      ttlMs,
      publishingAttempt(attemptId),
      COORDINATED,
    );
  }

  deleteDestinationIfAttempt(
    previewId: string,
    attemptId: string,
  ): Promise<boolean> {
    return this.cache.deleteIfFields(
      destinationKey(previewId),
      publishingAttempt(attemptId),
      COORDINATED,
    );
  }

  async acquireSaveClaim(
    previewId: string,
    ttlMs: number,
  ): Promise<string | null> {
    const claimId = randomUUID();
    const acquired = await this.cache.setIfAbsent(
      claimKey(previewId),
      claimId,
      ttlMs,
      COORDINATED,
    );
    return acquired ? claimId : null;
  }

  renewSaveClaim(
    previewId: string,
    claimId: string,
    ttlMs: number,
  ): Promise<boolean> {
    return this.cache.renewIfValue(
      claimKey(previewId),
      claimId,
      ttlMs,
      COORDINATED,
    );
  }

  releaseSaveClaim(previewId: string, claimId: string): Promise<void> {
    return this.cache.deleteIfValue(claimKey(previewId), claimId);
  }

  hasSaveClaim(previewId: string): Promise<boolean> {
    return this.cache.exists(claimKey(previewId), COORDINATED);
  }
}

function publishingAttempt(attemptId: string): Record<string, string> {
  return {
    'destination.status': 'publishing',
    'destination.attemptId': attemptId,
  };
}

function previewKey(previewId: string): string {
  return `${PREVIEW_KEY_PREFIX}:${previewId}`;
}

function latestKey(ownerUserId: string): string {
  return `${LATEST_KEY_PREFIX}:${ownerUserId}`;
}

function destinationKey(previewId: string): string {
  return `${previewKey(previewId)}:${DESTINATION_KEY_SUFFIX}`;
}

function claimKey(previewId: string): string {
  return `${previewKey(previewId)}:${CLAIM_KEY_SUFFIX}`;
}
