const WRITTEN_WITHOUT_SPACES =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u
const ELLIPSIS = '…'

export type CoverTitleFace = Readonly<{
  largest: number
  smallest: number
  step: number
  lineHeight: number
}>

export type CoverTitleLayout = Readonly<{
  size: number
  lines: readonly Readonly<{ text: string; baseline: number }>[]
}>

type InkSize = Readonly<{ width: number; ascent: number; descent: number }>
type MeasureInk = (text: string, size: number) => InkSize

const MAX_LINES = 3
const TWO_LINES_ABOVE_SIZE = 80

function graphemes(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
}

function breakableParts(title: string): string[] {
  return title
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word, index) => {
      const spaced = index === 0 ? word : ` ${word}`
      return WRITTEN_WITHOUT_SPACES.test(word) ? graphemes(spaced) : [spaced]
    })
}

function wrap(parts: readonly string[], fits: (line: string) => boolean): string[] {
  const lines: string[] = []
  let line = ''
  for (const part of parts) {
    if (line === '' || fits(line + part)) {
      line = line === '' ? part.trimStart() : line + part
    } else {
      lines.push(line)
      line = part.trimStart()
    }
  }
  return line === '' ? lines : [...lines, line]
}

function shorten(line: string, fits: (line: string) => boolean): string {
  const kept = graphemes(line)
  while (kept.length > 1 && !fits(`${kept.join('').trimEnd()}${ELLIPSIS}`)) {
    kept.pop()
  }
  return `${kept.join('').trimEnd()}${ELLIPSIS}`
}

function placeLines(
  lines: readonly string[],
  size: number,
  face: CoverTitleFace,
  boxHeight: number,
  measure: MeasureInk,
): Readonly<{ inkHeight: number; layout: CoverTitleLayout }> {
  const lineHeight = size * face.lineHeight
  const inks = lines.map((line) => measure(line, size))
  const top = Math.max(...inks.map(({ ascent }, index) => ascent - index * lineHeight))
  const bottom = Math.max(...inks.map(({ descent }, index) => descent + index * lineHeight))
  const inkHeight = top + bottom
  const firstBaseline = (boxHeight - inkHeight) / 2 + top

  return {
    inkHeight,
    layout: {
      size,
      lines: lines.map((text, index) => ({
        text,
        baseline: firstBaseline + index * lineHeight,
      })),
    },
  }
}

export function layOutCoverTitle(
  title: string,
  face: CoverTitleFace,
  box: Readonly<{ width: number; height: number }>,
  measure: MeasureInk,
): CoverTitleLayout {
  const parts = breakableParts(title)
  if (parts.length === 0) {
    return { size: face.smallest, lines: [] }
  }

  for (let size = face.largest; size >= face.smallest; size -= face.step) {
    const fits = (line: string) => measure(line, size).width <= box.width
    const lines = wrap(parts, fits)
    const maxLines = size > TWO_LINES_ABOVE_SIZE ? 2 : MAX_LINES
    if (lines.length <= maxLines && lines.every(fits)) {
      const { inkHeight, layout } = placeLines(lines, size, face, box.height, measure)
      if (inkHeight <= box.height) {
        return layout
      }
    }
  }

  const size = face.smallest
  const fits = (line: string) => measure(line, size).width <= box.width
  const lines = wrap(
    parts.flatMap((part) => (fits(part.trimStart()) ? [part] : graphemes(part))),
    fits,
  )
  const shown =
    lines.length <= MAX_LINES
      ? lines
      : [...lines.slice(0, MAX_LINES - 1), shorten(lines[MAX_LINES - 1], fits)]
  return placeLines(shown, size, face, box.height, measure).layout
}
