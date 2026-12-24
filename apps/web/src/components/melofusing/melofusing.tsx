import type { CSSProperties, ReactNode, RefObject } from 'react'
import type { GenerationProgress } from '@melofuse/contracts'
import { Handwritten } from '@/components/brand/handwritten'
import { GenerationProgressBar } from '@/components/playlist/generation-progress-bar'
import { RunLamp } from '@/components/playlist/run-lamp'
import { seedInk } from '@/components/playlist/song-ink'
import { Button } from '@/components/ui/button'
import { TapeCounter } from '@/components/ui/tape-counter'
import { useT } from '@/i18n/use-t'
import { useMelofusingReels } from './use-melofusing-reels'

type MelofusingProps = Readonly<{
  titleId: string
  title: string
  headingRef?: RefObject<HTMLHeadingElement | null>
  stage: string
  announcement: string
  progress: GenerationProgress | null
  counts: 'songs' | 'percent'
  picks: readonly string[]
  notes?: ReactNode
  isCancelling?: boolean
  onCancel?: () => void
  children?: ReactNode
}>

export function Melofusing({
  titleId,
  title,
  headingRef,
  stage,
  announcement,
  progress,
  counts,
  picks,
  notes,
  isCancelling = false,
  onCancel,
  children,
}: MelofusingProps) {
  const t = useT()
  const { Reels, failed } = useMelofusingReels()
  const matching = progress?.phase === 'matching_tracks' ? progress : null
  const inks =
    picks.length > 0 ? picks.map((_, position) => seedInk(position)) : [seedInk(0)]

  return (
    <div className="melofusing" data-reels={failed ? 'missing' : undefined}>
      <div className="melofusing-stage">
        {Reels ? (
          <Reels
            found={matching?.current ?? 0}
            total={matching?.total ?? 1}
            inks={inks}
          />
        ) : null}

        <div className="melofusing-tell">
          <p className="melofusing-plate px-4 py-2 type-body font-medium">
            <RunLamp state="recording" />
            {stage}
          </p>
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={headingRef ? -1 : undefined}
            className="melofusing-title outline-none"
          >
            {title}
          </h2>
          <output className="sr-only">{announcement}</output>

          {counts === 'songs' ? (
            <div className="melofusing-plate p-2 pe-4 type-body font-medium">
              <TapeCounter value={matching?.current ?? 0} />
              {matching ? (
                <p>
                  {t('create.progressCount', {
                    current: matching.current,
                    total: matching.total,
                  })}
                </p>
              ) : null}
              {progress ? (
                <p className="type-digits text-support text-ink-secondary">
                  {`${progress.percent}%`}
                </p>
              ) : null}
            </div>
          ) : null}
          {counts === 'percent' && progress ? (
            <p className="melofusing-plate px-4 py-2 type-digits text-title">
              {`${progress.percent}%`}
            </p>
          ) : null}
          <div className="melofusing-progress">
            <GenerationProgressBar progress={progress} progressLabel={stage} />
          </div>

          {children}
          {onCancel ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={isCancelling}
              onClick={onCancel}
            >
              {t('common.cancel')}
            </Button>
          ) : null}

          {picks.length > 0 ? (
            <ul className="melofusing-picks">
              {picks.map((name, position) => (
                <li
                  key={`${position}:${name}`}
                  style={{ '--ink': seedInk(position) } as CSSProperties}
                >
                  <Handwritten>{name}</Handwritten>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {notes ? <div className="melofusing-notes">{notes}</div> : null}
      </div>
    </div>
  )
}
