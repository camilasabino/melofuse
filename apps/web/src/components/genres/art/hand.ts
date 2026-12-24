import type { Transform } from './types'

type Point = [number, number]
type Segment = [c1: Point | null, c2: Point | null, end: Point]
export type SubPath = { from: Point; segments: Segment[]; closed: boolean }

const JITTER = 0.28
const BOW = 0.022
const MAX_BOW = 0.55

// Absolute M L H V C Q Z only.
export function parse(path: string): SubPath[] {
  const subPaths: SubPath[] = []
  let at: Point = [0, 0]
  let start: Point = [0, 0]
  let sub: SubPath

  const to = (end: Point, c1: Point | null = null, c2: Point | null = null) => {
    sub.segments.push([c1, c2, end])
    at = end
  }

  for (const [, op, raw] of path.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)) {
    const v = (raw.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    if (op === 'M') {
      sub = { from: [v[0], v[1]], segments: [], closed: false }
      subPaths.push(sub)
      at = start = [v[0], v[1]]
      for (let i = 2; i < v.length; i += 2) {
        to([v[i], v[i + 1]])
      }
    } else if (op === 'L') {
      for (let i = 0; i < v.length; i += 2) {
        to([v[i], v[i + 1]])
      }
    } else if (op === 'H') {
      to([v[0], at[1]])
    } else if (op === 'V') {
      to([at[0], v[0]])
    } else if (op === 'C') {
      for (let i = 0; i < v.length; i += 6) {
        to([v[i + 4], v[i + 5]], [v[i], v[i + 1]], [v[i + 2], v[i + 3]])
      }
    } else if (op === 'Q') {
      for (let i = 0; i < v.length; i += 4) {
        const [x, y, a, b] = v.slice(i)
        to(
          [a, b],
          [at[0] + ((x - at[0]) * 2) / 3, at[1] + ((y - at[1]) * 2) / 3],
          [a + ((x - a) * 2) / 3, b + ((y - b) * 2) / 3],
        )
      }
    } else {
      if (Math.hypot(at[0] - start[0], at[1] - start[1]) > 0.05) {
        to(start)
      }
      sub!.closed = true
    }
  }

  return subPaths
}

export function turn(
  subPaths: readonly SubPath[],
  { deg = 0, about = [24, 24], move = [0, 0], scale = 1 }: Transform,
): SubPath[] {
  const angle = (deg * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const apply = ([x, y]: Point): Point => {
    const u = (x - about[0]) * scale
    const v = (y - about[1]) * scale
    return [about[0] + u * cos - v * sin + move[0], about[1] + u * sin + v * cos + move[1]]
  }

  return subPaths.map((sub) => ({
    ...sub,
    from: apply(sub.from),
    segments: sub.segments.map(([c1, c2, end]) => [c1 && apply(c1), c2 && apply(c2), apply(end)]),
  }))
}

function seededNoise(seed: string): () => number {
  let h = 2166136261
  for (const char of seed) {
    h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296 * 2 - 1
  }
}

// The marker line: ends move a little and straight lines bow a little. Same seed, same drawing.
export function wobble(subPaths: readonly SubPath[], seed: string): SubPath[] {
  const noise = seededNoise(seed)
  const shift = (): Point => [noise() * JITTER, noise() * JITTER]

  return subPaths.map((sub) => {
    const first = shift()
    let at: Point = [sub.from[0] + first[0], sub.from[1] + first[1]]
    let move = first
    const from = at
    const segments = sub.segments.map(([a, b, end], i): Segment => {
      const next = sub.closed && i === sub.segments.length - 1 ? first : shift()
      const to: Point = [end[0] + next[0], end[1] + next[1]]
      let c1: Point
      let c2: Point
      if (a && b) {
        c1 = [a[0] + move[0], a[1] + move[1]]
        c2 = [b[0] + next[0], b[1] + next[1]]
      } else {
        const dx = to[0] - at[0]
        const dy = to[1] - at[1]
        const length = Math.hypot(dx, dy) || 1
        const k = (Math.max(-MAX_BOW, Math.min(MAX_BOW, noise() * BOW * length)) * 4) / 3
        c1 = [at[0] + dx / 3 - (dy / length) * k, at[1] + dy / 3 + (dx / length) * k]
        c2 = [at[0] + (dx * 2) / 3 - (dy / length) * k, at[1] + (dy * 2) / 3 + (dx / length) * k]
      }
      at = to
      move = next
      return [c1, c2, to]
    })
    return { ...sub, from, segments }
  })
}

const round = (value: number) => String(Math.round(value * 10) / 10)

export function print(subPaths: readonly SubPath[]): string {
  return subPaths
    .map((sub) => {
      const curves = sub.segments.map((points) => `C${points.flatMap((point) => point ?? []).map(round).join(' ')}`)
      return `M${sub.from.map(round).join(' ')}${curves.join('')}${sub.closed ? 'Z' : ''}`
    })
    .join('')
    .replace(/ -/g, '-')
}
