import { cn } from '@/lib/utils'

export type SegmentSize = 'sm' | 'md'

export const segmentGroupClass = 'pit max-w-full rounded-key p-1'

export function segmentOptionClass(selected: boolean, size: SegmentSize = 'md') {
  return cn(
    'flex min-h-11 items-center justify-center rounded-[0.375rem] pb-1.5 text-center leading-tight',
    size === 'sm' ? 'px-3 text-support' : 'px-4 type-control',
    selected ? 'metal-cap font-semibold' : 'font-medium text-ink-secondary hover:text-ink',
  )
}
