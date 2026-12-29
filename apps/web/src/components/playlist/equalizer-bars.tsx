import { cn } from '@/lib/utils'

const BARS = [
  'h-2 [animation-delay:-0.6s]',
  'h-3 [animation-delay:-0.3s]',
  'h-1.5',
]

export function EqualizerBars({ className }: Readonly<{ className?: string }>) {
  return (
    <span aria-hidden className={cn('flex h-3 shrink-0 items-end gap-0.5', className)}>
      {BARS.map((bar) => (
        <span
          key={bar}
          className={cn(
            'w-0.5 origin-bottom animate-equalizer bg-current motion-reduce:animate-none',
            bar,
          )}
        />
      ))}
    </span>
  )
}
