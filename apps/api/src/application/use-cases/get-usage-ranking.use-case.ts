import { Inject, Injectable } from '@nestjs/common';
import {
  USAGE_STATS_REPOSITORY,
  UsageStatsRepositoryPort,
  type UsageRankingKind,
  type UsageRankingPage,
} from '@/domain/repositories/usage-stats.repository.port';
import {
  USER_REPOSITORY,
  UserRepositoryPort,
} from '@/domain/repositories/user.repository.port';
import { BusinessRuleError } from '@/domain/errors/business-rule.error';
import { STATS_PAGE_SIZE } from '@/application/services/usage-stats.policy';

@Injectable()
export class GetUsageRankingUseCase {
  constructor(
    @Inject(USAGE_STATS_REPOSITORY)
    private readonly usage: UsageStatsRepositoryPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
  ) {}

  async execute(
    userId: string,
    { kind, offset }: { kind: UsageRankingKind; offset: number },
  ): Promise<UsageRankingPage> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new BusinessRuleError('User not found', 'USER_NOT_FOUND');
    }
    return this.usage.listRanking(userId, kind, {
      offset,
      limit: STATS_PAGE_SIZE,
      completeTies: true,
    });
  }
}
