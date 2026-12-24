import { describe, expect, it } from 'vitest'
import { requestSegments } from './ai-request-marks'

function marked(prompt: string, phrases: string[]) {
  return requestSegments(prompt, phrases)
    .map(({ text, unused }) => (unused ? `[${text}]` : text))
    .join('')
}

describe('requestSegments', () => {
  it('marks a quoted phrase and keeps every character of the request', () => {
    expect(marked('Deep cuts, for a long run', ['for a long run'])).toBe(
      'Deep cuts, [for a long run]',
    )
  })

  it('finds a phrase whatever its case', () => {
    expect(marked('Para Correr, 20 canciones', ['para correr'])).toBe(
      '[Para Correr], 20 canciones',
    )
  })

  it('leaves the request alone when the phrase was reworded', () => {
    expect(marked('Something for the gym', ['workout music'])).toBe('Something for the gym')
  })

  it('never marks part of a word', () => {
    expect(marked('Brunch songs to run', ['run'])).toBe('Brunch songs to [run]')
  })

  it('reads punctuation literally and prefers the longest phrase', () => {
    expect(marked('Fast (very fast) songs', ['fast', '(very fast)'])).toBe(
      '[Fast] [(very fast)] songs',
    )
  })
})
