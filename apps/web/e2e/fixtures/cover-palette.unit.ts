import { readFileSync } from 'node:fs'
import path from 'node:path'
import { COVER_INKS } from '@/lib/playlist-cover'

const theme = readFileSync(path.resolve(import.meta.dirname, '../../src/styles/theme.css'), 'utf8')

const token = (name: string) =>
  new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`).exec(theme)?.[1]

describe('playlist cover palette', () => {
  it('uses the colors of the design system', () => {
    expect(COVER_INKS).toEqual({
      sky: token('way-mix'),
      pink: token('way-discover'),
      mint: token('way-ai'),
      cream: token('paper'),
      print: token('print'),
      yellow: token('link'),
      orange: token('accent'),
    })
  })
})
