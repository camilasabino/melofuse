export type RequestSegment = Readonly<{ text: string; unused: boolean }>

function phrasePattern(phrases: readonly string[]): RegExp | null {
  const sources = phrases
    .map((phrase) => phrase.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((phrase) => phrase.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`))

  return sources.length > 0
    ? new RegExp(
        String.raw`(?<![\p{L}\p{N}])(${sources.join('|')})(?![\p{L}\p{N}])`,
        'giu',
      )
    : null
}

// The model quotes the listener, but not always to the letter: a phrase it reworded stays unmarked.
export function requestSegments(
  prompt: string,
  unusedPhrases: readonly string[],
): RequestSegment[] {
  const pattern = phrasePattern(unusedPhrases)
  if (!pattern) {
    return [{ text: prompt, unused: false }]
  }

  return prompt
    .split(pattern)
    .map((text, index) => ({ text, unused: index % 2 === 1 }))
    .filter(({ text }) => text !== '')
}
