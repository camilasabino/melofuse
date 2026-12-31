import { describe, expect, it } from 'vitest'
import { pageSlots } from '@/lib/pagination'

describe('pageSlots', () => {
  it.each([
    [1, 1, 1, [1]],
    [2, 7, 1, [1, 2, 3, 4, 5, 6, 7]],
    [1, 20, 1, [1, 2, 3, 4, 5, 'gap-after', 20]],
    [4, 20, 1, [1, 2, 3, 4, 5, 'gap-after', 20]],
    [5, 20, 1, [1, 'gap-before', 4, 5, 6, 'gap-after', 20]],
    [16, 20, 1, [1, 'gap-before', 15, 16, 17, 'gap-after', 20]],
    [17, 20, 1, [1, 'gap-before', 16, 17, 18, 19, 20]],
    [1, 9, 0, [1, 2, 3, 'gap-after', 9]],
    [4, 9, 0, [1, 'gap-before', 4, 'gap-after', 9]],
    [9, 9, 0, [1, 'gap-before', 7, 8, 9]],
  ])('shows page %i of %i with %i siblings', (page, pageCount, siblings, slots) => {
    expect(pageSlots(page, pageCount, siblings)).toEqual(slots)
  })

  it.each([0, 1])('keeps the same length and the current page with %i siblings', (siblings) => {
    for (let page = 1; page <= 30; page += 1) {
      const slots = pageSlots(page, 30, siblings)

      expect(slots).toHaveLength(siblings * 2 + 5)
      expect(slots).toContain(page)
    }
  })
})
