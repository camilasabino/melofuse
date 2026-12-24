import { dialMarks } from '@/components/ui/dial-marks'

describe('dialMarks', () => {
  it.each([
    [1, 50, [1, 10, 20, 30, 40, 50]],
    [2, 12, [2, 4, 6, 8, 10, 12]],
    [2, 11, [2, 4, 6, 8, 11]],
    [2, 3, [2, 3]],
    [4, 4, [4]],
  ])('numbers the scale from %i to %i without crowding its ends', (min, max, marks) => {
    expect(dialMarks(min, max)).toEqual(marks)
  })
})
