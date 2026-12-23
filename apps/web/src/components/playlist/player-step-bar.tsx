import { SkipBack, SkipForward } from 'lucide-react'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

export const PLAYER_STEP_BAR_HEIGHT_PX = 54

function StepButton({
  label,
  disabled,
  onClick,
  icon: Icon,
  iconSide,
}: Readonly<{
  label: string
  disabled: boolean
  onClick: () => void
  icon: typeof SkipBack
  iconSide: 'start' | 'end'
}>) {
  return (
    <button
      type="button"
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (!disabled) {
          onClick()
        }
      }}
      className={cn(
        'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-control border border-control px-2 text-support text-ink transition-colors sm:px-3',
        iconSide === 'end' && 'flex-row-reverse',
        disabled
          ? 'cursor-not-allowed opacity-40'
          : 'hover:border-control-hover hover:bg-hover',
        focusRing,
      )}
    >
      <Icon aria-hidden className="size-4 fill-current" />
      <span className="max-sm:sr-only">{label}</span>
    </button>
  )
}

export function PlayerStepBar({
  number,
  total,
  hint,
  announcement,
  onPrevious,
  onNext,
}: Readonly<{
  number: number
  total: number
  hint: string | null
  announcement: string
  onPrevious: () => void
  onNext: () => void
}>) {
  const t = useT()

  return (
    <div className="flex items-center gap-2 border-y border-divider px-2 py-1">
      <StepButton
        label={t('preview.previousTrack')}
        disabled={number <= 1}
        onClick={onPrevious}
        icon={SkipBack}
        iconSide="start"
      />
      <div className="min-w-0 flex-1 text-center text-fine text-ink-muted">
        {hint ? null : (
          <p className="tabular-nums">
            {t('preview.trackPosition', { number, total })}
          </p>
        )}
        <p role="status" className={hint ? undefined : 'sr-only'}>
          {hint ?? announcement}
        </p>
      </div>
      <StepButton
        label={t('preview.nextTrack')}
        disabled={number >= total}
        onClick={onNext}
        icon={SkipForward}
        iconSide="end"
      />
    </div>
  )
}
