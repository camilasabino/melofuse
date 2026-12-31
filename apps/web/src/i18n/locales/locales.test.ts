import { describe, expect, it } from 'vitest'
import { en } from './en'
import { es } from './es'
import { pt } from './pt'

function placeholders(message: string): string[] {
  return [...message.matchAll(/\{([^}]+)\}/g)]
    .map((match) => match[1])
    .sort()
}

const SPOTIFY_ACCESS_KEYS = [
  'authError.restricted',
  'authError.denied',
  'authError.failed',
  'authError.expired',
  'authError.moreInfo',
  'landing.accessNote',
  'landing.accessMore',
  'spotifyAccess.title',
  'spotifyAccess.intro',
  'spotifyAccess.whyTitle',
  'spotifyAccess.whyBody',
  'spotifyAccess.retry',
  'spotifyAccess.optionsTitle',
  'spotifyAccess.withoutTitle',
  'spotifyAccess.withoutBody',
  'spotifyAccess.withTitle',
  'spotifyAccess.withBody',
  'spotifyAccess.privatePlaylists',
  'spotifyAccess.otherAccount',
  'spotifyAccess.continue',
] as const satisfies ReadonlyArray<keyof typeof en>

const ARTIFICIAL_ACCESS_COPY = [
  /funciones conectadas/i,
  /acceso conectado/i,
  /spotify-connected/i,
  /recursos conectados/i,
  /acesso conectado/i,
]

describe('locale contracts', () => {
  it('does not tie stats to saving a result', () => {
    for (const locale of [en, es, pt]) {
      expect(locale['preferences.persistToLibraryHint']).not.toMatch(
        /stats|estadísticas|estatísticas/i,
      )
    }
  })

  it('keeps the same keys in every locale', () => {
    const englishKeys = Object.keys(en).sort()

    expect(Object.keys(es).sort()).toEqual(englishKeys)
    expect(Object.keys(pt).sort()).toEqual(englishKeys)
  })

  it('keeps interpolation variables aligned across locales', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      const expected = placeholders(en[key])

      expect(placeholders(es[key]), key).toEqual(expected)
      expect(placeholders(pt[key]), key).toEqual(expected)
    }
  })

  it('explains Spotify access in concrete language', () => {
    const locales = [en, es, pt]

    for (const key of SPOTIFY_ACCESS_KEYS) {
      for (const locale of locales) {
        for (const pattern of ARTIFICIAL_ACCESS_COPY) {
          expect(locale[key], key).not.toMatch(pattern)
        }
      }
      expect(en[key].trim().length, key).toBeGreaterThan(0)
      expect(es[key].trim().length, key).toBeGreaterThan(0)
      expect(pt[key].trim().length, key).toBeGreaterThan(0)
    }

    expect(es['authError.restricted']).not.toMatch(/podés|probá|tenés|empezalo/i)
    expect(es['authError.denied']).not.toMatch(/podés|probá/i)
    expect(es['authError.failed']).not.toMatch(/probá/i)
    expect(es['authError.expired']).not.toMatch(/empezalo/i)
    for (const [key, value] of Object.entries(es)) {
      expect(value, key).not.toMatch(/volvé|tenés|podés|hacé|probá|empezalo|semilla|elegís|terminás|descartá/i)
    }
    expect(en['spotifyAccess.whyBody']).not.toMatch(/\d/)
    expect(es['spotifyAccess.whyBody']).not.toMatch(/\d/)
    expect(pt['spotifyAccess.whyBody']).not.toMatch(/\d/)
    expect(en['spotifyAccess.otherAccount']).not.toMatch(/request access|invitation/i)
    expect(es['spotifyAccess.otherAccount']).not.toMatch(/solicitud|invitación/i)
    expect(pt['spotifyAccess.otherAccount']).not.toMatch(/solicit|convite/i)
    expect(en['landing.accessMore']).toBe('Spotify access requirements')
    expect(es['landing.accessMore']).toBe('Requisitos de acceso a Spotify')
    expect(pt['landing.accessMore']).toBe('Requisitos de acesso ao Spotify')
  })

  it('offers four executable Create with AI examples in every locale', () => {
    const exampleKeys = [
      'ai.suggestion.artists',
      'ai.suggestion.genres',
      'ai.suggestion.discoverArtist',
      'ai.suggestion.discoverTrack',
    ] as const
    const dropped = [
      /sin maná/i,
      /nada de maná/i,
      /no coldplay/i,
      /rock argentino/i,
      /argentine rock/i,
      /soda stereo/i,
      /roberto carlos/i,
    ]

    expect(en['ai.subtitle']).toBe(
      'Start with artists, a song, genres or a mood. Add details like a target length or songs to leave out. You’ll review what we understood before creating your playlist.',
    )
    expect(es['ai.subtitle']).toBe(
      'Empieza con artistas, una canción, géneros o un estado de ánimo. Puedes indicar una duración aproximada o qué canciones quieres excluir. Podrás revisar lo que entendimos antes de crear la playlist.',
    )
    expect(pt['ai.subtitle']).toBe(
      'Comece com artistas, uma música, gêneros ou um clima. Você pode indicar uma duração aproximada ou dizer quais músicas quer deixar de fora. Confira o que a gente entendeu antes de criar a playlist.',
    )

    expect(en['ai.promptPlaceholder']).toBe('An hour of calm music')
    expect(es['ai.promptPlaceholder']).toBe('Una hora de música tranquila')
    expect(pt['ai.promptPlaceholder']).toBe('Uma hora de música tranquila')

    expect(en['ai.suggestion.artists']).toBe(
      '24 songs by Gal Costa and Jorge Ben Jor, a mix of hits and deep cuts',
    )
    expect(en['ai.suggestion.genres']).toBe('1 hour of reggaeton, no live versions')
    expect(en['ai.suggestion.discoverArtist']).toBe('Music like Fleetwood Mac from the ’70s and ’80s')
    expect(en['ai.suggestion.discoverTrack']).toBe('15 songs like Lebanese Blonde by Thievery Corporation')

    expect(es['ai.suggestion.artists']).toBe(
      '24 canciones de Gal Costa y Jorge Ben Jor, con hits y temas menos conocidos',
    )
    expect(es['ai.suggestion.genres']).toBe(
      '1 hora de reguetón, sin versiones en vivo',
    )
    expect(es['ai.suggestion.discoverArtist']).toBe('Música parecida a Fleetwood Mac de los 70 y los 80')
    expect(es['ai.suggestion.discoverTrack']).toBe(
      '15 canciones parecidas a Lebanese Blonde de Thievery Corporation',
    )

    expect(pt['ai.suggestion.artists']).toBe(
      '24 músicas de Gal Costa e Jorge Ben Jor, misturando sucessos e faixas menos conhecidas',
    )
    expect(pt['ai.suggestion.genres']).toBe('1 hora de reggaeton, sem versões ao vivo')
    expect(pt['ai.suggestion.discoverArtist']).toBe(
      'Músicas parecidas com as do Fleetwood Mac, dos anos 70 e 80',
    )
    expect(pt['ai.suggestion.discoverTrack']).toBe(
      '15 músicas parecidas com Lebanese Blonde, do Thievery Corporation',
    )

    expect(exampleKeys).toHaveLength(4)

    for (const locale of [en, es, pt]) {
      const examples = exampleKeys.map((key) => locale[key])
      const onboarding = [locale['ai.promptPlaceholder'], ...examples]

      expect(new Set(examples).size).toBe(exampleKeys.length)
      expect(examples).not.toContain(locale['ai.promptPlaceholder'])
      expect(locale['ai.promptPlaceholder']).toMatch(/hour|hora/)
      expect(locale['ai.promptPlaceholder']).toMatch(/calm|tranquila/)
      expect(locale['ai.suggestion.artists']).toMatch(/Gal Costa/)
      expect(locale['ai.suggestion.artists']).toMatch(/Jorge Ben Jor/)
      expect(locale['ai.suggestion.artists']).toMatch(/\b24\b/)
      expect(locale['ai.suggestion.genres']).toMatch(/reggaeton|reguetón/i)
      expect(locale['ai.suggestion.genres']).toMatch(/\b1 (hour|hora)\b/)
      expect(locale['ai.suggestion.genres']).toMatch(/live|vivo/)
      expect(locale['ai.suggestion.discoverArtist']).toMatch(/Fleetwood Mac/)
      expect(locale['ai.suggestion.discoverArtist']).toMatch(/70/)
      expect(locale['ai.suggestion.discoverArtist']).toMatch(/80/)
      expect(locale['ai.suggestion.discoverTrack']).toMatch(/Lebanese Blonde/)
      expect(locale['ai.suggestion.discoverTrack']).toMatch(/Thievery Corporation/)
      expect(locale['ai.suggestion.discoverTrack']).toMatch(/\b15\b/)
      expect(examples.join('\n')).not.toMatch(/Oasis|Maná|Coldplay|Roberto Carlos/)
      expect(locale['ai.suggestion.artists']).not.toMatch(/vivo|live|voces|vocals|vozes/i)
      expect(locale['ai.suggestion.genres']).not.toMatch(/Gal Costa|Fleetwood Mac|Lebanese Blonde|Oasis/)
      expect(locale['ai.suggestion.discoverArtist']).not.toMatch(/\b15\b|\b20\b|\b24\b|vivo|live|voces|vocals|vozes/i)
      expect(locale['ai.suggestion.discoverTrack']).not.toMatch(/vivo|live|voces|vocals|vozes|Fleetwood/i)

      for (const example of examples) {
        expect(example.trim().length).toBeGreaterThan(0)
        expect(example).not.toMatch(/artist mix|genre mix|discover|familiarity|familiaridad|familiaridade/i)
      }
      for (const pattern of dropped) {
        for (const line of onboarding) {
          expect(line).not.toMatch(pattern)
        }
      }
    }
  })

  it('separates discarding a proposal from closing the refinement composer', () => {
    expect(en['ai.refine.review.cancel']).toBe('Discard changes')
    expect(es['ai.refine.review.cancel']).toBe('Descartar cambios')
    expect(pt['ai.refine.review.cancel']).toBe('Descartar mudanças')

    for (const locale of [en, es, pt]) {
      expect(locale['ai.refine.review.cancel']).not.toBe(locale['ai.refine.cancel'])
    }
  })

  it('starts the accessible name of the pin control with its visible label', () => {
    for (const locale of [en, es, pt]) {
      expect(locale['ai.refine.keepTrack'].startsWith(`${locale['ai.refine.keepLabel']} `)).toBe(true)
    }
  })

  it('keeps brand wording out of functional copy', () => {
    const brandKeys = new Set(['brand.tagline', 'landing.mix.title', 'landing.ai.title'])

    for (const locale of [en, es, pt]) {
      for (const [key, value] of Object.entries(locale)) {
        if (!brandKeys.has(key)) {
          expect(value, key).not.toMatch(/fuselist|melofus(ion|ión|ão|iones|ões|ing|er)/i)
        }
      }
    }
  })
})
