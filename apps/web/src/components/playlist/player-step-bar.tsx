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
        'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-control px-2 pb-0.5 text-support font-medium @min-[26rem]/steps:px-3',
        iconSide === 'end' && 'flex-row-reverse',
        disabled
          ? 'cursor-not-allowed text-ink-secondary shadow-[inset_0_0_0_1px_var(--color-divider)]'
          : 'metal-cap hover:brightness-110',
        focusRing,
      )}
    >
      <Icon aria-hidden className="size-4 fill-current" />
      <span className="sr-only @min-[26rem]/steps:not-sr-only">{label}</span>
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
    <div className="@container/steps">
      <div className="flex items-center gap-2 shadow-[inset_0_-1px_0_var(--color-divider)] px-2 py-1.25 @min-[36rem]/stage:group-data-docked/deck:shadow-none">
        <StepButton
          label={t('preview.previousTrack')}
          disabled={number <= 1}
          onClick={onPrevious}
          icon={SkipBack}
          iconSide="start"
        />
        <div className={cn('flex-1 text-center text-fine text-ink-secondary', hint && 'min-w-0')}>
          {hint ? null : (
            <p className="type-digits text-support whitespace-nowrap text-ink">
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
    </div>
  )
}
