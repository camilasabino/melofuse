import { DEFAULT_DISCOVER_ARTISTS } from '@/domain/constants';
import {
  DISCOVER_ARTIST_TIME_BUDGET_MS,
  isDiscoverArtistTimeSpent,
} from './discover-artist-time-budget';
import { withinGenerationDeadline } from './generation-cancellation';

describe('isDiscoverArtistTimeSpent', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const after = (elapsedMs: number, resolved: number, msPerSearch: number) =>
    withinGenerationDeadline(() => {
      jest.advanceTimersByTime(elapsedMs);
      return Promise.resolve(isDiscoverArtistTimeSpent(resolved, msPerSearch));
    });

  it.each([
    [0, 30, 800, false],
    [60_000, 30, 800, false],
    [110_000, 30, 800, true],
    [0, 30, 3_700, true],
  ])(
    'after %i ms with %i artists at %i ms per search: %s',
    async (elapsedMs, resolved, msPerSearch, spent) => {
      await expect(after(elapsedMs, resolved, msPerSearch)).resolves.toBe(
        spent,
      );
    },
  );

  it('never stops below the default artist count', async () => {
    await expect(
      after(
        DISCOVER_ARTIST_TIME_BUDGET_MS + 50_000,
        DEFAULT_DISCOVER_ARTISTS - 1,
        10_000,
      ),
    ).resolves.toBe(false);
  });

  it('does not apply to work that has no deadline', () => {
    jest.advanceTimersByTime(DISCOVER_ARTIST_TIME_BUDGET_MS * 2);

    expect(isDiscoverArtistTimeSpent(40, 10_000)).toBe(false);
  });
});
