import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AiSessionSchema, type AiIntentSummary as AiIntentSummaryDto } from '@melofuse/contracts'
import { aiIntent, reviewedAiSession } from '@/test/ai-session-fixtures'
import { AiIntentSummary } from './ai-intent-summary'

const PICKS_NOT_INCLUDED = 'Your picks aren’t included.'

function renderSummary(overrides: Partial<AiIntentSummaryDto>) {
  return render(<AiIntentSummary intent={{ ...aiIntent, ...overrides }} />)
}

describe('AiIntentSummary seeds', () => {
  it('says a mix is based on its artists', () => {
    renderSummary({})

    expect(screen.getByText('Based on')).toBeInTheDocument()
    expect(screen.getByText('Radiohead · Interpol')).toBeInTheDocument()
    expect(screen.queryByText(PICKS_NOT_INCLUDED)).not.toBeInTheDocument()
  })

  it('says a Discover is similar to every artist and leaves them out', () => {
    renderSummary({ kind: 'discover_artist' })

    expect(screen.getByText('Similar to')).toBeInTheDocument()
    expect(screen.getByText('Radiohead · Interpol')).toBeInTheDocument()
    expect(screen.getByText(PICKS_NOT_INCLUDED)).toBeInTheDocument()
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
  })
})
