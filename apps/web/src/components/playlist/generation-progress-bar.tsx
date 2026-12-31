import type { GenerationProgress } from '@melofuse/contracts'

import { cn } from '@/lib/utils'

export function GenerationProgressBar({
  progress,
  progressLabel,
}: Readonly<{
  progress: GenerationProgress | null
  progressLabel: string
}>) {
  const percent = progress?.percent ?? 0
  return (
    <progress
      className={cn(
        'generation-progress w-full overflow-hidden',
        !progress && 'generation-progress--indeterminate',
      )}
      max={100}
      value={progress ? percent : undefined}
      aria-label={progressLabel}
    />
  )
}
