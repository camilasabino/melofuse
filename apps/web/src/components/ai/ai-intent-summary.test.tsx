import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AiSessionSchema, type AiIntentSummary as AiIntentSummaryDto } from '@melofuse/contracts'
import { aiIntent, reviewedAiSession } from '@/test/ai-session-fixtures'
import { AiIntentSummary } from './ai-intent-summary'

const ARTISTS_NOT_INCLUDED = 'Songs by the reference artists aren’t included.'
const SONGS_NOT_INCLUDED = 'The reference songs aren’t included.'

function renderSummary(overrides: Partial<AiIntentSummaryDto>) {
  return render(<AiIntentSummary intent={{ ...aiIntent, ...overrides }} />)
}

describe('AiIntentSummary seeds', () => {
  it('says a mix is based on its artists', () => {
    renderSummary({})

    expect(screen.getByText('Based on')).toBeInTheDocument()
    expect(screen.getByText('Radiohead · Interpol')).toBeInTheDocument()
    expect(screen.queryByText(ARTISTS_NOT_INCLUDED)).not.toBeInTheDocument()
    expect(screen.queryByText(SONGS_NOT_INCLUDED)).not.toBeInTheDocument()
  })

  it('says a Discover is similar to every artist and leaves them out', () => {
    renderSummary({ kind: 'discover_artist' })

    expect(screen.getByText('Similar to')).toBeInTheDocument()
    expect(screen.getByText('Radiohead · Interpol')).toBeInTheDocument()
    expect(screen.getByText(ARTISTS_NOT_INCLUDED)).toBeInTheDocument()
    expect(screen.queryByText(SONGS_NOT_INCLUDED)).not.toBeInTheDocument()
  })

  it('lists every song seed from a response with more than one', () => {
    const session = AiSessionSchema.parse(
      reviewedAiSession({
        ...aiIntent,
        kind: 'discover_track',
        artists: [],
        seedTrack: { title: 'Creep', artist: 'Radiohead' },
        additionalSeedTracks: [{ title: 'Yellow', artist: null }],
      }),
    )

    render(<AiIntentSummary intent={session.intent!} />)

    expect(screen.getByText('Creep by Radiohead · Yellow')).toBeInTheDocument()
    expect(screen.getByText(SONGS_NOT_INCLUDED)).toBeInTheDocument()
    expect(screen.queryByText(ARTISTS_NOT_INCLUDED)).not.toBeInTheDocument()
  })
})

describe('AiIntentSummary artist limit', () => {
  const discover = { kind: 'discover_artist', artists: ['Radiohead'] } as const

  it('says nothing when no limit was asked for', () => {
    renderSummary({ ...discover, artists: ['Radiohead'] })

    expect(screen.queryByText('Artist limit')).not.toBeInTheDocument()
  })

  it('shows the limit apart from the artists it starts from', () => {
    renderSummary({ ...discover, artists: ['Radiohead', 'Muse', 'Blur'], maxArtists: 2 })

    expect(screen.getByText('Radiohead · Muse · Blur')).toBeInTheDocument()
    expect(screen.getByText('Artist limit')).toBeInTheDocument()
    expect(screen.getByText('Up to 2 artists')).toBeInTheDocument()
  })

  it('shows the number that was asked for when the limit was adjusted', () => {
    renderSummary({ ...discover, artists: ['Radiohead'], maxArtists: 12, requestedMaxArtists: 20 })

    expect(screen.getByText('Up to 12 artists (you asked for 20)')).toBeInTheDocument()
  })

  it.each(['artist_mix', 'genre_mix', 'discover_track'] as const)(
    'says a %s does not use the limit',
    (kind) => {
      renderSummary({ kind, maxArtists: 3 })

      expect(screen.getByText('Not used here')).toBeInTheDocument()
      expect(screen.queryByText('Up to 3 artists')).not.toBeInTheDocument()
    },
  )
})
