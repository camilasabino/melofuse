import { describe, expect, it } from 'vitest'
import {
  DOUBTFUL_GENRES,
  FAMILY_RULES,
  resolveGenreFamily,
  splitList,
} from '@/components/genres/genre-families'

describe('resolveGenreFamily', () => {
  it('lets an exact genre override the word in its name', () => {
    expect(resolveGenreFamily('funk carioca')).toBe('reggae')
    expect(resolveGenreFamily('happy hardcore')).toBe('rave')
  })

  it('takes the last known word of the name', () => {
    expect(resolveGenreFamily('folk metal')).toBe('metal')
    expect(resolveGenreFamily('latin jazz')).toBe('jazz')
    expect(resolveGenreFamily('melodic death metal')).toBe('metal')
    expect(resolveGenreFamily('afro-house')).toBe('house')
  })

  it('ignores case, accents and extra spacing', () => {
    expect(resolveGenreFamily('  Reggaetón ')).toBe('urbano')
    expect(resolveGenreFamily('Hip   Hop')).toBe('hiphop')
  })

  it('falls back when no word is known', () => {
    expect(resolveGenreFamily('xyzzy-unknown-genre')).toBe('any')
    expect(resolveGenreFamily('')).toBe('any')
  })

  it('keeps a doubtful name on the fallback even with a known word', () => {
    expect(resolveGenreFamily('trap metal')).toBe('any')
    expect(resolveGenreFamily('desert blues')).toBe('any')
  })

  it('lists every word and exact genre only once', () => {
    const rules = Object.values(FAMILY_RULES)
    const words = rules.flatMap((rule) => splitList(rule.words))
    const genres = rules
      .flatMap((rule) => ('genres' in rule ? splitList(rule.genres) : []))
      .concat(splitList(DOUBTFUL_GENRES))

    expect(words).toHaveLength(new Set(words).size)
    expect(genres).toHaveLength(new Set(genres).size)
  })
})
