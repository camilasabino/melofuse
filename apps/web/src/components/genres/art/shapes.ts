import type { Stroke, Transform } from './types'

const K = 0.5523

export const o = (x: number, y: number, a: number, b = a) =>
  `M${x - a} ${y}C${x - a} ${y - b * K} ${x - a * K} ${y - b} ${x} ${y - b}C${x + a * K} ${y - b} ${x + a} ${y - b * K} ${x + a} ${y}C${x + a} ${y + b * K} ${x + a * K} ${y + b} ${x} ${y + b}C${x - a * K} ${y + b} ${x - a} ${y + b * K} ${x - a} ${y}Z`

export const box = (x: number, y: number, w: number, h: number, r = 0) =>
  r
    ? `M${x + r} ${y}L${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}L${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`
    : `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`

export const heart = (x: number) =>
  `M${x} 34C${x - 6} 29 ${x - 9} 25.5 ${x - 9} 21C${x - 9} 17 ${x - 6.2} 15 ${x - 3.8} 15C${x - 1.8} 15 ${x - 0.5} 16.2 ${x} 18C${x + 0.5} 16.2 ${x + 1.8} 15 ${x + 3.8} 15C${x + 6.2} 15 ${x + 9} 17 ${x + 9} 21C${x + 9} 25.5 ${x + 6} 29 ${x} 34Z`

export const star = (x: number, y: number, outer: number, inner = outer * 0.45) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = ((i * 36 - 90) * Math.PI) / 180
    const radius = i % 2 ? inner : outer
    return `${(x + radius * Math.cos(angle)).toFixed(2)} ${(y + radius * Math.sin(angle)).toFixed(2)}`
  })
  return `M${points.join('L')}Z`
}

export const at = (transform: Transform, strokes: readonly Stroke[]): Stroke[] =>
  strokes.map(([role, path, own]) => [role, path, own ? [transform, ...own] : [transform]])
