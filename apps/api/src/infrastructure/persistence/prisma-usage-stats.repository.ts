import { Injectable } from '@nestjs/common';
import { SeedKind } from '@prisma/client';
import {
  UsageStatsRepositoryPort,
  type SeedUsageInput,
  type RankedSeedUsage,
  type UsageRankingKind,
  type UsageRankingPage,
  type UsageRankingPageRequest,
  type UserUsageStatsSnapshot,
} from '@/domain/repositories/usage-stats.repository.port';
import { PrismaService } from './prisma.service';

const SEED_KINDS: Record<UsageRankingKind, SeedKind> = {
  artist: SeedKind.ARTIST,
  genre: SeedKind.GENRE,
};

@Injectable()
export class PrismaUsageStatsRepository implements UsageStatsRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async recordCreation(input: {
    userId: string;
    kind: UsageRankingKind;
    seeds: SeedUsageInput[];
  }): Promise<void> {
    const now = new Date();
    const seeds = dedupeSeeds(input.seeds);

    await this.prisma.$transaction(async (tx) => {
      await tx.userUsageStats.upsert({
        where: { userId: input.userId },
        create: {
          userId: input.userId,
          artistMixCount: input.kind === 'artist' ? 1 : 0,
          genreMixCount: input.kind === 'genre' ? 1 : 0,
        },
        update:
          input.kind === 'artist'
            ? { artistMixCount: { increment: 1 } }
            : { genreMixCount: { increment: 1 } },
      });

      for (const seed of seeds) {
        const kind = SEED_KINDS[seed.kind];
        await tx.seedUsage.upsert({
          where: {
            userId_kind_seedKey: {
              userId: input.userId,
              kind,
              seedKey: seed.seedKey,
            },
          },
          create: {
            userId: input.userId,
            kind,
            seedKey: seed.seedKey,
            name: seed.name,
            useCount: 1,
            lastUsedAt: now,
          },
          update: {
            name: seed.name,
            useCount: { increment: 1 },
            lastUsedAt: now,
          },
        });
      }
    });
  }

  async getStats(
    userId: string,
    options: { topLimit?: number } = {},
  ): Promise<UserUsageStatsSnapshot> {
    const topLimit = Math.min(Math.max(options.topLimit ?? 10, 1), 40);

    const firstPage = { offset: 0, limit: topLimit, completeTies: true };

    const [counters, artists, genres] = await Promise.all([
      this.prisma.userUsageStats.findUnique({ where: { userId } }),
      this.listRanking(userId, 'artist', firstPage),
      this.listRanking(userId, 'genre', firstPage),
    ]);

    return {
      artistMixCount: counters?.artistMixCount ?? 0,
      genreMixCount: counters?.genreMixCount ?? 0,
      uniqueArtists: artists.total,
      uniqueGenres: genres.total,
      topArtists: artists.items,
      topGenres: genres.items,
    };
  }

  async listRanking(
    userId: string,
    kind: UsageRankingKind,
    { offset, limit, completeTies = false }: UsageRankingPageRequest,
  ): Promise<UsageRankingPage> {
    const where = { userId, kind: SEED_KINDS[kind] };

    const [total, rows] = await Promise.all([
      this.prisma.seedUsage.count({ where }),
      this.findRanked(where, offset, limit),
    ]);

    const end = offset + rows.length;
    const last = rows.at(-1);
    if (completeTies && last && end < total) {
      const tieEnd = await this.prisma.seedUsage.count({
        where: { ...where, useCount: { gte: last.useCount } },
      });
      if (tieEnd > end) {
        rows.push(...(await this.findRanked(where, end, tieEnd - end)));
      }
    }

    return { items: rows.map((row) => toRanked(row)), total };
  }

  private findRanked(
    where: { userId: string; kind: SeedKind },
    skip: number,
    take: number,
  ) {
    return this.prisma.seedUsage.findMany({
      where,
      orderBy: [{ useCount: 'desc' }, { name: 'asc' }, { seedKey: 'asc' }],
      skip,
      take,
    });
  }

  async resetStats(userId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.seedUsage.deleteMany({ where: { userId } }),
      this.prisma.userUsageStats.deleteMany({ where: { userId } }),
    ]);
  }
}

function toRanked(row: {
  seedKey: string;
  name: string;
  useCount: number;
  lastUsedAt: Date;
}): RankedSeedUsage {
  return {
    seedKey: row.seedKey,
    name: row.name,
    useCount: row.useCount,
    lastUsedAt: row.lastUsedAt.toISOString(),
  };
}

function dedupeSeeds(seeds: SeedUsageInput[]): SeedUsageInput[] {
  const seen = new Set<string>();
  const out: SeedUsageInput[] = [];
  for (const seed of seeds) {
    const key = `${seed.kind}:${seed.seedKey}`;
    if (!seed.seedKey.trim() || !seed.name.trim() || seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push({
      kind: seed.kind,
      seedKey: seed.seedKey.trim(),
      name: seed.name.trim(),
    });
  }
  return out;
}
