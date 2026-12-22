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
});
