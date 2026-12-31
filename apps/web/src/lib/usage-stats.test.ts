import { describe, expect, it } from 'vitest'
import {
  barWidthPercent,
  shownInTie,
  tiedGroups,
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

describe('tiedGroups', () => {
  const groupsOf = (...counts: number[]) =>
    tiedGroups(counts.map((useCount) => ({ useCount }))).map(
      ({ rank, start, members }) => ({ rank, start, size: members.length }),
    )

  it('puts tied rows under one rank and keeps the ranks consecutive', () => {
    expect(groupsOf(5, 3, 3, 1)).toEqual([
      { rank: 1, start: 0, size: 1 },
      { rank: 2, start: 1, size: 2 },
      { rank: 3, start: 3, size: 1 },
    ])
    expect(groupsOf(2, 2, 2)).toEqual([{ rank: 1, start: 0, size: 3 }])
    expect(groupsOf()).toEqual([])
  })

  it('keeps the order of the tied rows', () => {
    const [group] = tiedGroups([
      { useCount: 2, name: 'b' },
      { useCount: 2, name: 'a' },
    ])

    expect(group.members.map(({ name }) => name)).toEqual(['b', 'a'])
  })
})

describe('shownInTie', () => {
  it('previews a large tie, and never hides just one or two names', () => {
    expect(shownInTie(4)).toBe(4)
    expect(shownInTie(8)).toBe(8)
    expect(shownInTie(9)).toBe(6)
    expect(shownInTie(20, 18)).toBe(20)
    expect(shownInTie(21, 18)).toBe(18)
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
