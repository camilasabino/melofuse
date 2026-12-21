import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { SpotifyPreviewStateDto } from '@melofuse/contracts';
import {
  PROVIDER_QUOTA,
  type ProviderQuotaPort,
} from '@/domain/repositories/provider-quota.port';
import { recordInterruptedPreviewAction } from '@/application/services/generation-metrics';
import { PreviewError } from '@/domain/errors/preview.error';
import { Playlist } from '@/domain/playlist/playlist.entity';
import {
  destinationRecordFor,
  withDestination,
  type SpotifyPreview,
  type SpotifyPreviewDestinationRecord,
} from '@/domain/preview/spotify-preview';
import { isSettled } from '@/domain/publication/spotify-destination';
import { PUBLICATION_OUTCOME_RETENTION_MS } from '@/domain/preview/spotify-preview.policy';
import {
  partialPositions,
  selectTracks,
  type TrackOccurrenceRef,
} from '@/domain/playlist/track-selection';
import type {
  PublishingSpotifyDestination,
  SpotifyDestination,
} from '@/domain/publication/spotify-destination';
import {
  SPOTIFY_PREVIEW_REPOSITORY,
  type SpotifyPreviewRepositoryPort,
} from '@/domain/repositories/spotify-preview.repository.port';
import { fromTrackResponse } from '@/application/dto/playlist-response.dto';
import { toSpotifyPreviewStateResponse } from '@/application/dto/spotify-preview-response.dto';
import {
  assertInterruptedPreviewCooldown,
  readableDestination,
  readableLivePreview,
} from '@/application/services/spotify-preview-access';
import {
  logPreviewDiagnostic,
  logPreviewSave,
  saveFailureOutcome,
  saveOutcomeOf,
} from '@/application/services/spotify-preview-observability';
import {
  SpotifyPublicationRunner,
  type DestinationStore,
  type SelectedPublicationPlaylist,
} from '@/application/services/spotify-publication.runner';
import type { User } from '@/domain/user/user.entity';

export interface SaveSpotifyPreviewCommand {
  previewId: string;
  userId: string;
  name: string;
  coverImageBase64?: string;
  persistToLibrary: boolean;
  trackSelection?: TrackOccurrenceRef[];
  confirmInterruptedTrackCount?: number;
}

@Injectable()
export class SaveSpotifyPreviewUseCase {
  constructor(
    @Inject(SPOTIFY_PREVIEW_REPOSITORY)
    private readonly previews: SpotifyPreviewRepositoryPort,
    private readonly runner: SpotifyPublicationRunner,
    @Inject(PROVIDER_QUOTA) private readonly providerQuota: ProviderQuotaPort,
  ) {}

  async execute(
    command: SaveSpotifyPreviewCommand,
  ): Promise<SpotifyPreviewStateDto> {
    const store = new SpotifyPreviewDestinationStore(this.previews, command);
    let destination: SpotifyDestination | null;
    try {
      ({ destination } = await this.runner.run({
        userId: command.userId,
        store,
        coverImageBase64: command.coverImageBase64,
        persistToLibrary: command.persistToLibrary,
        loadPlaylist: (user) => {
          const selected = store.playlistFor(user);
          const interruption = store.preview?.interruption;
          if (interruption) {
            recordInterruptedPreviewAction(
              'accepted',
              selected.playlist.trackCount,
            );
            assertInterruptedPreviewCooldown(interruption);
            this.providerQuota.assertAvailable();
          }
          return selected;
        },
        inProgressError: () => PreviewError.saveInProgress(),
        onOutcome: (event) => {
          if (
            store.preview?.interruption &&
            event.outcome === 'published' &&
            event.trackCount !== undefined
          ) {
            recordInterruptedPreviewAction('saved', event.trackCount);
          }
          logPreviewSave(saveOutcomeOf(event), {
            kind: event.playlistKind,
            trackCount: event.trackCount,
            interrupted: Boolean(store.preview?.interruption),
          });
        },
        onDiagnostic: (event) =>
          logPreviewDiagnostic(event, Boolean(store.preview?.interruption)),
      }));
    } catch (error) {
      logPreviewSave(saveFailureOutcome(error), {
        interrupted: Boolean(store.preview?.interruption),
      });
      throw error;
    }

    const preview = await this.livePreview(store, command);
    return toSpotifyPreviewStateResponse({
      previewId: command.previewId,
      expiresAt: store.previewExpiresAt,
      playlist: preview?.playlist ?? null,
      interruption: preview?.interruption,
      destination: destination ?? (await store.currentDestination()),
    });
  }

  private async livePreview(
    store: SpotifyPreviewDestinationStore,
    command: SaveSpotifyPreviewCommand,
  ) {
    const preview =
      store.preview ??
      readableLivePreview(
        await this.previews.find(command.previewId),
        command.userId,
        new Date(),
      );
    return preview;
  }
}

class SpotifyPreviewDestinationStore implements DestinationStore {
  private current: SpotifyPreviewDestinationRecord | null = null;
  private loaded: SpotifyPreview | null = null;
  private expiresAt = '';
  private attempt: { id: string; name: string } | null = null;
  private selectedName = '';

  constructor(
    private readonly previews: SpotifyPreviewRepositoryPort,
    private readonly command: SaveSpotifyPreviewCommand,
  ) {}

  get preview(): SpotifyPreview | null {
    return this.loaded;
  }

  get previewExpiresAt(): string {
    return this.expiresAt;
  }

  async read(): Promise<SpotifyDestination | null> {
    const record = readableDestination(
      await this.previews.findDestination(this.command.previewId),
      this.command.userId,
    );
    if (record) {
      this.current = record;
      this.expiresAt = record.previewExpiresAt;
      return record.destination;
    }

    const preview = readableLivePreview(
      await this.previews.find(this.command.previewId),
      this.command.userId,
      new Date(),
    );
    if (!preview) {
      throw PreviewError.notFound();
    }
    this.loaded = preview;
    this.expiresAt = preview.expiresAt;
    return null;
  }

  async currentDestination(): Promise<SpotifyDestination | null> {
    const record = await this.previews.findDestination(this.command.previewId);
    return record?.destination ?? null;
  }

  playlistFor(user: User): SelectedPublicationPlaylist {
    if (!this.loaded) {
      throw PreviewError.notFound();
    }
    const { playlist, interruption } = this.loaded;
    const { name, trackSelection, confirmInterruptedTrackCount } = this.command;
    const { tracks, positions } = selectTracks(playlist.tracks, trackSelection);
    if (
      interruption &&
      (!trackSelection || confirmInterruptedTrackCount !== tracks.length)
    ) {
      throw PreviewError.confirmationRequired();
    }
    const created = Playlist.create({
      id: randomUUID(),
      userId: user.id,
      name,
      description: playlist.description,
      seeds: [...playlist.seeds],
      tracks: tracks.map(fromTrackResponse),
      generation: playlist.generation,
    });
    this.selectedName = created.name.getValue();
    return {
      playlist: created,
      positions: partialPositions(positions, playlist.tracks.length),
    };
  }

  acquireClaim(ttlMs: number): Promise<string | null> {
    return this.previews.acquireSaveClaim(this.command.previewId, ttlMs);
  }

  renewClaim(claimId: string, ttlMs: number): Promise<boolean> {
    return this.previews.renewSaveClaim(this.command.previewId, claimId, ttlMs);
  }

  releaseClaim(claimId: string): Promise<void> {
    return this.previews.releaseSaveClaim(this.command.previewId, claimId);
  }

  async start(publishing: PublishingSpotifyDestination): Promise<boolean> {
    if (!this.loaded) {
      throw PreviewError.notFound();
    }
    const record = destinationRecordFor(this.loaded, publishing, new Date());
    const started = await this.previews.createDestinationIfAbsent(
      record,
      PUBLICATION_OUTCOME_RETENTION_MS,
    );
    if (started) {
      this.current = record;
      this.attempt = { id: publishing.attemptId, name: this.selectedName };
    }
    return started;
  }

  async saveOutcome(
    destination: SpotifyDestination,
    attemptId: string,
  ): Promise<boolean> {
    if (!this.current) {
      throw PreviewError.notFound();
    }
    if (isSettled(destination) && this.attempt?.id === attemptId) {
      await this.recordPublishedName(this.attempt.name);
    }
    this.current = withDestination(this.current, destination, new Date());
    return this.previews.saveDestinationOutcome(
      this.current,
      attemptId,
      PUBLICATION_OUTCOME_RETENTION_MS,
    );
  }

  private async recordPublishedName(name: string): Promise<void> {
    const preview = this.loaded;
    if (!preview || preview.playlist.name === name) {
      return;
    }
    const ttlMs = Date.parse(preview.expiresAt) - Date.now();
    if (ttlMs <= 0) {
      return;
    }
    const renamed = { ...preview, playlist: { ...preview.playlist, name } };
    this.loaded = renamed;
    try {
      await this.previews.create(renamed, ttlMs);
    } catch {
      logPreviewDiagnostic(
        'state_not_persisted',
        Boolean(preview.interruption),
      );
    }
  }

  restore(attemptId: string): Promise<boolean> {
    return this.previews.deleteDestinationIfAttempt(
      this.command.previewId,
      attemptId,
    );
  }
}
