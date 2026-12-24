const STEPS = [1, 2, 5, 10] as const
const MAX_INTERVALS = 6
const MIN_GAP_IN_STEPS = 0.6

export function dialMarks(min: number, max: number): number[] {
  if (max <= min) {
    return [min]
  }
  const step = STEPS.find((candidate) => (max - min) / candidate <= MAX_INTERVALS) ?? 10
  const gap = step * MIN_GAP_IN_STEPS
  const inner: number[] = []
  for (let mark = Math.ceil(min / step) * step; mark < max; mark += step) {
    if (mark - min >= gap && max - mark >= gap) {
      inner.push(mark)
    }
  }
  return [min, ...inner, max]
}
