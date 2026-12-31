import type {
  UsageRankingKind,
  UsageRankingPage,
  UserUsageStats,
} from '@melofuse/contracts';

export const USAGE_STATS_REPOSITORY = 'USAGE_STATS_REPOSITORY' as const;

export type SeedUsageInput = {
  kind: UsageRankingKind;
  seedKey: string;
  name: string;
};

export type {
  RankedSeedUsage,
  UsageRankingKind,
  UsageRankingPage,
} from '@melofuse/contracts';
export type UserUsageStatsSnapshot = UserUsageStats;

export type UsageRankingPageRequest = {
  offset: number;
  limit: number;
  /** Exceeds the limit when needed, so a page never ends inside a tie. */
  completeTies?: boolean;
};

export interface UsageStatsRepositoryPort {
  recordCreation(input: {
    userId: string;
    kind: UsageRankingKind;
    seeds: SeedUsageInput[];
  }): Promise<void>;

  getStats(
    userId: string,
    options?: { topLimit?: number },
  ): Promise<UserUsageStatsSnapshot>;

  listRanking(
    userId: string,
    kind: UsageRankingKind,
    page: UsageRankingPageRequest,
  ): Promise<UsageRankingPage>;

  resetStats(userId: string): Promise<void>;
}
