import { Inject, Injectable } from '@nestjs/common';
import {
  USAGE_STATS_REPOSITORY,
  type UsageStatsRepositoryPort,
} from '@/domain/repositories/usage-stats.repository.port';
import { usageRecordFor, type UsagePlaylist } from './playlist-usage-record';

@Injectable()
export class CreationUsageRecorder {
  constructor(
    @Inject(USAGE_STATS_REPOSITORY)
    private readonly usageStats: UsageStatsRepositoryPort,
  ) {}

  async record(
    userId: string,
    created: UsagePlaylist,
    onFailure: (error: unknown) => void,
  ): Promise<void> {
    try {
      await this.usageStats.recordCreation({
        userId,
        ...usageRecordFor(created),
      });
    } catch (error) {
      onFailure(error);
    }
  }
}
