import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Cassette, type CassetteLabel } from '@/components/brand/cassette'
import { RunLamp, type RunLampState } from '@/components/playlist/run-lamp'
import { buttonVariants } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

export const resumeKeyClass = buttonVariants({
  variant: 'secondary',
  size: 'sm',
  className: 'mb-0 max-sm:max-w-28 max-sm:px-2.5',
})

function DismissButton({ onDismiss }: Readonly<{ onDismiss: () => void }>) {
  const t = useT()

  return (
    <button
      type="button"
      aria-label={t('runStatus.dismiss')}
      onClick={onDismiss}
      className={cn(
        'inline-flex size-11 items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-hover hover:text-ink',
        focusRing,
      )}
    >
      <X aria-hidden className="size-4.5" />
    </button>
  )
}

export function ResumeStrip({
  label,
  title,
  detail,
  lamp,
  cassette = 'raw',
  rightReelShare = 0,
  action,
  onDismiss,
  children,
}: Readonly<{
  label: string
  title: string
  detail: string | null
  lamp?: RunLampState
  cassette?: CassetteLabel
  rightReelShare?: number
  action: ReactNode
  onDismiss?: () => void
  children?: ReactNode
}>) {
  return (
    <section aria-label={label} className="resume-strip">
      <div aria-hidden className="w-22 max-sm:hidden">
        <Cassette
          label={cassette}
          rightReelShare={rightReelShare}
          turning={lamp === 'recording'}
        />
      </div>
      <div className="min-w-0 space-y-0.5">
        <h2 className="resume-strip-title text-ink">
          {lamp ? <RunLamp state={lamp} /> : null}
          {title}
        </h2>
        {detail ? (
          <p title={detail} className="resume-strip-detail type-caption text-ink-secondary">
            {detail}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {action}
        {onDismiss ? <DismissButton onDismiss={onDismiss} /> : null}
      </div>
      {children}
    </section>
  )
}
