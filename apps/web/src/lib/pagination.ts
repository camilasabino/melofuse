export type PageSlot = number | 'gap-before' | 'gap-after'

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index)
}

/* The number of slots never changes while paging, so the controls stay put. */
export function pageSlots(page: number, pageCount: number, siblings: number): PageSlot[] {
  const slots = siblings * 2 + 5
  if (pageCount <= slots) {
    return range(1, pageCount)
  }

  const edgeRun = slots - 2
  if (page <= edgeRun - siblings) {
    return [...range(1, edgeRun), 'gap-after', pageCount]
  }
  if (page >= pageCount - edgeRun + siblings + 1) {
    return [1, 'gap-before', ...range(pageCount - edgeRun + 1, pageCount)]
  }
  return [1, 'gap-before', ...range(page - siblings, page + siblings), 'gap-after', pageCount]
}
