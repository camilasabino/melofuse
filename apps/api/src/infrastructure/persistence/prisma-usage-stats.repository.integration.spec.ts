import { PrismaUsageStatsRepository } from './prisma-usage-stats.repository';
import type { PrismaService } from './prisma.service';
import {
  insertUser,
  requirePostgresForTests,
  testDatabaseUrl,
  TestDatabases,
  type TestDatabase,
} from './postgres-database.testing';
import type { SeedUsageInput } from '@/domain/repositories/usage-stats.repository.port';

const describeWithPostgres = requirePostgresForTests()
  ? describe
  : describe.skip;

const CONCURRENT_CREATIONS = 8;
const USER_ID = 'user-a';

const ARTISTS: SeedUsageInput[] = ['sade', 'bjork', 'fela'].map((id) => ({
  kind: 'artist',
  seedKey: id,
  name: `Synthetic ${id}`,
}));

describeWithPostgres('usage stats writes against Postgres', () => {
  const databases = new TestDatabases(testDatabaseUrl!);
  let db: TestDatabase;
  let prisma: ReturnType<TestDatabase['client']>;
  let stats: PrismaUsageStatsRepository;

  beforeAll(() => databases.prepare());
  afterAll(() => databases.dropAll());

  beforeEach(() => {
    db = databases.fresh();
    prisma = db.client(CONCURRENT_CREATIONS);
    stats = new PrismaUsageStatsRepository(prisma as unknown as PrismaService);
    insertUser(db, USER_ID);
    db.sql('DELETE FROM user_usage_stats; DELETE FROM seed_usages');
  });

  afterEach(() => prisma.$disconnect());

  function createConcurrently() {
    return Promise.all(
      Array.from({ length: CONCURRENT_CREATIONS }, (_, index) =>
        stats.recordCreation({
          userId: USER_ID,
          kind: 'artist',
          seeds: index % 2 === 0 ? ARTISTS : [...ARTISTS].reverse(),
        }),
      ),
    );
  }

  async function expectCounts(expected: number) {
    const snapshot = await stats.getStats(USER_ID);

    expect(snapshot.artistMixCount).toBe(expected);
    expect(snapshot.genreMixCount).toBe(0);
    expect(
      snapshot.topArtists.map(({ seedKey, useCount }) => [seedKey, useCount]),
    ).toEqual([
      ['bjork', expected],
      ['fela', expected],
      ['sade', expected],
    ]);
  }

  it('counts every concurrent first creation of a user with shared seeds', async () => {
    await createConcurrently();

    await expectCounts(CONCURRENT_CREATIONS);
  });

  it('keeps counting concurrent creations over existing rows', async () => {
    await createConcurrently();
    await createConcurrently();

    await expectCounts(CONCURRENT_CREATIONS * 2);
  });

  it('writes nothing for a user that no longer exists', async () => {
    db.sql(`DELETE FROM users WHERE "id" = '${USER_ID}'`);

    await expect(
      stats.recordCreation({ userId: USER_ID, kind: 'artist', seeds: ARTISTS }),
    ).rejects.toThrow();

    expect(db.rows('SELECT * FROM user_usage_stats')).toEqual([]);
    expect(db.rows('SELECT * FROM seed_usages')).toEqual([]);
  });

  describe('ranking pages', () => {
    function seed(
      seedKey: string,
      name: string,
      useCount: number,
      userId = USER_ID,
    ) {
      db.sql(
        `INSERT INTO seed_usages ("id", "userId", "kind", "seedKey", "name", "useCount", "lastUsedAt", "updatedAt")
         VALUES ('${userId}-${seedKey}', '${userId}', 'ARTIST', '${seedKey}', '${name}', ${useCount}, now(), now())`,
      );
    }

    async function pageKeys(offset: number, limit: number) {
      const page = await stats.listRanking(USER_ID, 'artist', {
        offset,
        limit,
      });
      return [page.items.map(({ seedKey }) => seedKey), page.total];
    }

    beforeEach(() => {
      seed('echo', 'Echo', 1);
      seed('homonym-b', 'Homonym', 3);
      seed('delta', 'Delta', 3);
      seed('homonym-a', 'Homonym', 3);
      seed('alpha', 'Alpha', 5);
      insertUser(db, 'user-b');
      seed('stranger', 'Aaron', 9, 'user-b');
    });

    it('splits one stable order into pages, through ties and identical names', async () => {
      await expect(pageKeys(0, 3)).resolves.toEqual([
        ['alpha', 'delta', 'homonym-a'],
        5,
      ]);
      await expect(pageKeys(3, 3)).resolves.toEqual([['homonym-b', 'echo'], 5]);
    });

    it('extends a page to the end of its last tie when asked to', async () => {
      const page = async (offset: number, limit: number) => {
        const { items, total } = await stats.listRanking(USER_ID, 'artist', {
          offset,
          limit,
          completeTies: true,
        });
        return [items.map(({ seedKey }) => seedKey), total];
      };

      await expect(page(0, 1)).resolves.toEqual([['alpha'], 5]);
      await expect(page(0, 2)).resolves.toEqual([
        ['alpha', 'delta', 'homonym-a', 'homonym-b'],
        5,
      ]);
      await expect(page(4, 2)).resolves.toEqual([['echo'], 5]);
    });

    it('opens the stats with whole ties', async () => {
      const { topArtists } = await stats.getStats(USER_ID, { topLimit: 2 });

      expect(topArtists).toHaveLength(4);
    });

    it('returns an empty page past the end', async () => {
      await expect(pageKeys(5, 3)).resolves.toEqual([[], 5]);
      await expect(pageKeys(Number.MAX_SAFE_INTEGER, 3)).resolves.toEqual([
        [],
        5,
      ]);
    });

    it('keeps each kind apart', async () => {
      await expect(
        stats.listRanking(USER_ID, 'genre', { offset: 0, limit: 3 }),
      ).resolves.toEqual({ items: [], total: 0 });
    });

    it('returns nothing after a reset, leaving other users alone', async () => {
      await stats.resetStats(USER_ID);

      await expect(pageKeys(0, 3)).resolves.toEqual([[], 0]);
      await expect(
        stats.listRanking('user-b', 'artist', { offset: 0, limit: 1 }),
      ).resolves.toMatchObject({ items: [{ seedKey: 'stranger' }] });
    });
  });
});
