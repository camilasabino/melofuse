import { describe, expect, it } from 'vitest'
import { messages } from '@/i18n/all-messages'
import { LOCALES } from '@/i18n/messages'
import {
  buildDefaultPlaylistDescription,
  buildDefaultPlaylistName,
  buildDiscoverArtistDescription,
  buildDiscoverPlaylistName,
  withoutGeneratedPrefix,
} from './playlist-name'

describe('buildDefaultPlaylistName', () => {
  it('names a single artist with Melofuse · Mix', () => {
    expect(
      buildDefaultPlaylistName({
        names: ['Radiohead'],
      }),
    ).toBe('Melofuse · Mix · Radiohead')
  })

  it('summarizes many artists after Mix', () => {
    expect(
      buildDefaultPlaylistName({
        names: ['A', 'B', 'C', 'D'],
      }),
    ).toBe('Melofuse · Mix · A + 3')
  })

  it('names genres the same way', () => {
    expect(
      buildDefaultPlaylistName({
        names: ['Jazz', 'Acid Jazz'],
      }),
    ).toBe('Melofuse · Mix · Jazz + Acid Jazz')
  })

  it('falls back when names are empty', () => {
    expect(buildDefaultPlaylistName({ names: ['  ', ''] })).toBe(
      'Melofuse · Mix',
    )
  })

  it('uses the active language when a translator is provided', () => {
    const translate = (key: string, vars?: Record<string, string | number>) => {
      if (key === 'playlist.name.mixEmpty') {
        return 'Melofuse · Mezcla'
      }
      return `Melofuse · Mezcla · ${vars?.seeds ?? ''}`
    }

    expect(
      buildDefaultPlaylistName({
        names: ['Radiohead'],
        translate,
      }),
    ).toBe('Melofuse · Mezcla · Radiohead')
  })
})

describe('buildDefaultPlaylistName with a region', () => {
  const translate = (key: string, vars?: Record<string, string | number>) =>
    key === 'playlist.name.mixEmpty'
      ? 'Melofuse · Mezcla'
      : `Melofuse · Mezcla · ${vars?.seeds ?? ''}`

  it('appends the region label after the seed summary', () => {
    expect(
      buildDefaultPlaylistName({ names: ['Rock'], regionLabel: 'Argentina' }),
    ).toBe('Melofuse · Mix · Rock · Argentina')
    expect(
      buildDefaultPlaylistName({
        names: ['Rock', 'Pop'],
        regionLabel: 'Reino Unido',
        translate,
      }),
    ).toBe('Melofuse · Mezcla · Rock + Pop · Reino Unido')
    expect(
      buildDefaultPlaylistName({
        names: ['Rock', 'Pop', 'Indie'],
        regionLabel: 'Reino Unido',
        translate,
      }),
    ).toBe('Melofuse · Mezcla · Rock + 2 · Reino Unido')
  })

  it('keeps the region when a long localized summary is truncated', () => {
    const name = buildDefaultPlaylistName({
      names: ['X'.repeat(120), 'Pop'],
      regionLabel: 'Reino Unido',
      translate,
    })

    expect(name).toHaveLength(100)
    expect(name.startsWith('Melofuse · Mezcla · XXX')).toBe(true)
    expect(name.endsWith('… · Reino Unido')).toBe(true)
  })
})

describe('buildDiscoverPlaylistName', () => {
  it('includes the seed and falls back for blank seeds', () => {
    expect(buildDiscoverPlaylistName('Cher')).toBe(
      'Melofuse · Discover · Cher',
    )
    expect(buildDiscoverPlaylistName('  ')).toBe(
      'Melofuse · Discover · Discover',
    )
  })
})

describe('buildDefaultPlaylistDescription', () => {
  it('uses localized templates when provided', () => {
    const translate = (
      key:
        | 'playlist.description.empty'
        | 'playlist.description.one'
        | 'playlist.description.two'
        | 'playlist.description.many',
      vars?: Record<string, string | number>,
    ) => `${key}:${JSON.stringify(vars ?? {})}`

    expect(buildDefaultPlaylistDescription([], translate)).toBe(
      'playlist.description.empty:{}',
    )
    expect(buildDefaultPlaylistDescription(['Sade'], translate)).toBe(
      'playlist.description.one:{"name":"Sade"}',
    )
    expect(
      buildDefaultPlaylistDescription(['Sade', 'Prince'], translate),
    ).toBe('playlist.description.two:{"first":"Sade","second":"Prince"}')
    expect(
      buildDefaultPlaylistDescription(['Sade', 'Prince', 'Björk'], translate),
    ).toBe('playlist.description.many:{"first":"Sade","count":2}')
  })

  it('keeps the English fallback for non-UI callers', () => {
    expect(buildDefaultPlaylistDescription([])).toBe('Made with Melofuse.')
    expect(buildDefaultPlaylistDescription(['Sade'])).toBe(
      'Made with Melofuse from Sade.',
    )
    expect(buildDefaultPlaylistDescription(['A', 'B'])).toBe(
      'Made with Melofuse from A and B.',
    )
    expect(buildDefaultPlaylistDescription(['A', 'B', 'C'])).toBe(
      'Made with Melofuse from A and 2 more.',
    )
  })
})

describe('buildDiscoverArtistDescription', () => {
  const translate = (_key: string, vars: Record<string, string>) => `From ${vars.seed}.`

  it('joins the seeds with the conjunction of the locale', () => {
    expect(buildDiscoverArtistDescription(['Sade'], 'en', translate)).toBe('From Sade.')
    expect(buildDiscoverArtistDescription(['Sade', 'Ismael'], 'es', translate)).toBe(
      'From Sade e Ismael.',
    )
    expect(buildDiscoverArtistDescription(['A', 'B', 'C'], 'pt', translate)).toBe(
      'From A, B e C.',
    )
  })

  it('fits the description limit of the request', () => {
    const names = Array.from({ length: 5 }, (_, index) => `${index}`.repeat(80))

    expect(buildDiscoverArtistDescription(names, 'en', translate)).toHaveLength(300)
  })
})

describe('withoutGeneratedPrefix', () => {
  it.each(LOCALES)('keeps only the seeds of a generated name in %s', (locale) => {
    const mix = messages[locale]['playlist.name.mix'].replace('{seeds}', 'Sade + Maxwell')
    const discover = messages[locale]['playlist.name.discover'].replace('{seed}', 'Sade')

    expect(withoutGeneratedPrefix(mix)).toBe('Sade + Maxwell')
    expect(withoutGeneratedPrefix(discover)).toBe('Sade')
  })

  it('leaves a name with nothing after the way readable', () => {
    expect(withoutGeneratedPrefix('Melofuse · Mix')).toBe('Mix')
  })

  it.each(['Late night jazz', 'My Melofuse · Mix · Sade', 'Melofuse', 'Mix · Sade'])(
    'does not touch "%s"',
    (name) => {
      expect(withoutGeneratedPrefix(name)).toBe(name)
    },
  )
})
