import { useId } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { GenerationProgressBar } from '@/components/playlist/generation-progress-bar'
import { describeRun } from '@/components/playlist/playlist-run-presentation'
import { PLAYLIST_RUN_COPY } from '@/components/playlist/playlist-run-copy'
import { RunLamp } from '@/components/playlist/run-lamp'
import { buttonVariants } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { isCreateHome } from '@/lib/app-navigation'
import { cn, focusRing } from '@/lib/utils'
import {
  isRunBusy,
  usePlaylistRunStore,
  type PlaylistRun,
} from '@/stores/playlist-run-store'

function RunStatusCard({ run }: Readonly<{ run: PlaylistRun }>) {
  const t = useT()
  const titleId = useId()
  const { title, action, detail, progress, lamp } = describeRun(run, t)
  const isBusy = isRunBusy(run)
  const activeProgress = run.status.phase === 'active' ? run.status.progress : null

  return (
    <section
      aria-label={t('runStatus.label')}
      className="animate-fade-up fixed inset-x-3 bottom-[calc(var(--dock-height)+0.75rem)] z-40 space-y-3 panel-face p-4 sm:inset-x-auto sm:right-6 sm:w-96"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p
            id={titleId}
            className="flex items-start gap-2.5 text-support font-medium text-ink"
          >
            <span className="flex h-5 items-center">
              <RunLamp state={lamp} />
            </span>
            {t(title)}
          </p>
          {detail ? (
            <p className="break-words text-fine text-ink-secondary">{detail}</p>
          ) : null}
        </div>
        {isBusy ? null : (
          <button
            type="button"
            aria-label={t('runStatus.dismiss')}
            onClick={() => usePlaylistRunStore.getState().markSeen(run.id)}
            className={cn(
              'shrink-0 rounded-control p-1.5 text-ink-secondary transition-colors hover:bg-hover hover:text-ink',
              focusRing,
            )}
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
      {progress ? (
        <GenerationProgressBar
          progress={activeProgress}
          progressLabel={t(title)}
        />
      ) : null}
      <Link
        to={PLAYLIST_RUN_COPY[run.spec.feature].originPath}
        aria-describedby={titleId}
        className={buttonVariants({ variant: 'secondary', size: 'sm' })}
      >
        {t(action)}
      </Link>
    </section>
  )
}

function terminalAnnouncement(
  run: PlaylistRun,
  t: ReturnType<typeof useT>,
): { message: string; isFailure: boolean } | null {
  if (isRunBusy(run)) {
    return null
  }
  const { title, detail, isFailure } = describeRun(run, t)
  return {
    message: [t(title), detail].filter(Boolean).join('. '),
    isFailure,
  }
}

export function PlaylistRunStatus() {
  const t = useT()
  const { pathname } = useLocation()
  const run = usePlaylistRunStore((state) => state.run)
  const isOriginRoute =
    run !== null && pathname === PLAYLIST_RUN_COPY[run.spec.feature].originPath
  const visibleRun =
    run !== null &&
    !isOriginRoute &&
    (isRunBusy(run) || !run.seen)
      ? run
      : null
  const announcement = visibleRun ? terminalAnnouncement(visibleRun, t) : null

  return (
    <>
      <output className="sr-only">
        {announcement && !announcement.isFailure ? announcement.message : ''}
      </output>
      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {announcement?.isFailure ? announcement.message : ''}
      </div>
      {visibleRun && !isCreateHome(pathname) ? (
        <RunStatusCard run={visibleRun} />
      ) : null}
    </>
  )
}
