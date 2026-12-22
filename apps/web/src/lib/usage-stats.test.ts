import { describe, expect, it } from 'vitest'
import {
  barWidthPercent,
  competitionRanks,
  isUsageStatsEmpty,
  uniqueBySeedKey,
} from '@/lib/usage-stats'

describe('usage stats emptiness', () => {
  it('is empty with zero counters', () => {
    expect(
      isUsageStatsEmpty({
        artistMixCount: 0,
        genreMixCount: 0,
        uniqueArtists: 0,
        uniqueGenres: 0,
        topArtists: [],
        topGenres: [],
      }),
    ).toBe(true)
  })

  it('is not empty when mixes exist without unique seeds yet', () => {
    expect(
      isUsageStatsEmpty({
        artistMixCount: 2,
        genreMixCount: 0,
        uniqueArtists: 0,
        uniqueGenres: 0,
        topArtists: [],
        topGenres: [],
      }),
    ).toBe(false)
  })
})

describe('barWidthPercent', () => {
  it('is linear relative to the highest count', () => {
    expect(barWidthPercent(10, 10)).toBe(100)
    expect(barWidthPercent(5, 10)).toBe(50)
    expect(barWidthPercent(1, 4)).toBe(25)
  })

  it('handles empty values', () => {
    expect(barWidthPercent(0, 10)).toBe(0)
    expect(barWidthPercent(3, 0)).toBe(0)
  })
})

describe('competitionRanks', () => {
  const ranksOf = (...counts: number[]) =>
    competitionRanks(counts.map((useCount) => ({ useCount })))

  it('shares a rank between tied rows and skips the taken positions', () => {
    expect(ranksOf(5, 3, 3, 1)).toEqual([1, 2, 2, 4])
    expect(ranksOf(2, 2, 2)).toEqual([1, 1, 1])
    expect(ranksOf(3, 2, 1)).toEqual([1, 2, 3])
    expect(ranksOf()).toEqual([])
  })
})

describe('uniqueBySeedKey', () => {
  const row = (seedKey: string, name: string) => ({
    seedKey,
    name,
    useCount: 1,
    lastUsedAt: '2026-12-22T00:00:00.000Z',
  })

  it('drops a row repeated across pages and keeps homonyms apart', () => {
    expect(
      uniqueBySeedKey([
        row('a', 'Homonym'),
        row('b', 'Homonym'),
        row('a', 'Homonym'),
      ]).map(({ seedKey }) => seedKey),
    ).toEqual(['a', 'b'])
  })
})
