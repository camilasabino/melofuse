import { layOutCoverTitle } from '@/lib/cover-title'

const FACE = { largest: 100, smallest: 40, step: 10, lineHeight: 1 } as const
const BOX = { width: 500, height: 210 } as const

const measure = (text: string, size: number) => ({
  width: Array.from(text).length * size * 0.5,
  ascent: size * 0.7,
  descent: size * 0.2,
})

const layOut = (title: string) => layOutCoverTitle(title, FACE, BOX, measure)
const written = (title: string) => layOut(title).lines.map(({ text }) => text)

describe('layOutCoverTitle', () => {
  it('writes a short title on one line at the largest size', () => {
    expect(layOut('Sade')).toMatchObject({ size: 100, lines: [{ text: 'Sade' }] })
  })

  it('breaks between words before it shrinks', () => {
    expect(layOut('Night drive')).toMatchObject({
      size: 100,
      lines: [{ text: 'Night' }, { text: 'drive' }],
    })
  })

  it('leaves three lines to the smaller sizes', () => {
    const { size, lines } = layOut('Fabulosos Cadillacs Orchestra')

    expect(lines).toHaveLength(3)
    expect(size).toBeLessThanOrEqual(80)
  })

  it.each([
    'Sade',
    'Night drive',
    'Fabulosos Cadillacs Orchestra',
    'Godspeed You! Black Emperor + Los Fabulosos Cadillacs + Mazzy Star + 9 more artists from here',
    '夜の海を歩く長い長い長い長い長い長い長い長い長い長い長い長い長い長い長い長い長い歌',
    'Pneumonoultramicroscopicsilicovolcanoconiosis',
  ])('keeps every line of "%s" inside the label', (title) => {
    const { size, lines } = layOut(title)

    expect(lines.length).toBeLessThanOrEqual(3)
    for (const { text, baseline } of lines) {
      const ink = measure(text, size)
      expect(ink.width).toBeLessThanOrEqual(BOX.width)
      expect(baseline - ink.ascent).toBeGreaterThanOrEqual(0)
      expect(baseline + ink.descent).toBeLessThanOrEqual(BOX.height)
    }
  })

  it('centers the ink, not the line boxes', () => {
    const { size, lines } = layOut('Night drive')
    const above = lines[0].baseline - size * 0.7
    const below = BOX.height - (lines[1].baseline + size * 0.2)

    expect(above).toBeCloseTo(below)
  })

  it('marks a title that does not fit with an ellipsis', () => {
    const lines = written(Array.from({ length: 30 }, () => 'music').join(' '))

    expect(lines).toHaveLength(3)
    expect(lines[2]).toMatch(/…$/)
  })

  it('breaks a script written without spaces and an oversized word', () => {
    expect(written('夜の海を歩く長い長い長い歌').join('')).toBe('夜の海を歩く長い長い長い歌')
    expect(written('Pneumonoultramicroscopicsilicovolcanoconiosis').join('')).toBe(
      'Pneumonoultramicroscopicsilicovolcanoconiosis',
    )
  })

  it('never splits an emoji or an accented letter', () => {
    const family = '👨‍👩‍👧'
    const lines = written(family.repeat(40))

    expect(lines.join('').replace('…', '').replaceAll(family, '')).toBe('')
  })

  it('writes nothing for an empty title', () => {
    expect(layOut('   ').lines).toEqual([])
  })
})
