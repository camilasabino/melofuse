import type { GenreFamily } from '@/components/genres/genre-families'
import { BAND_DRAWINGS } from './band-drawings'
import { CONCERT_DRAWINGS } from './concert-drawings'
import { ELECTRONIC_DRAWINGS } from './electronic-drawings'
import { GROOVE_DRAWINGS } from './groove-drawings'
import { parse, print, turn, wobble } from './hand'
import { ROOTS_DRAWINGS } from './roots-drawings'
import type { Drawing } from './types'

export const DRAWINGS: Readonly<Record<GenreFamily, Drawing>> = {
  ...BAND_DRAWINGS,
  ...CONCERT_DRAWINGS,
  ...ELECTRONIC_DRAWINGS,
  ...GROOVE_DRAWINGS,
  ...ROOTS_DRAWINGS,
}

export type ArtPart = Readonly<{ role: string; detail: boolean; d: string }>

const OFF_REGISTER = [1.7, 1.4]
const cache = new Map<GenreFamily, readonly ArtPart[]>()

function draw(family: GenreFamily): ArtPart[] {
  return DRAWINGS[family].map(([name, path, moves = []], index) => {
    const detail = name.startsWith('d.')
    const role = name.replace('d.', '')
    const placed = moves.reduceRight(turn, parse(path))
    const drawn = wobble(placed, `${family}:${role === 'line' ? index : `${role}${index}`}`)
    return {
      role,
      detail,
      d: print(role === 'fill' ? turn(drawn, { move: OFF_REGISTER }) : drawn),
    }
  })
}

export function genreArt(family: GenreFamily): readonly ArtPart[] {
  let art = cache.get(family)
  if (!art) {
    art = draw(family)
    cache.set(family, art)
  }
  return art
}
