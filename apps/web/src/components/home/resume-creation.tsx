import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GenerationProgressBar } from '@/components/playlist/generation-progress-bar'
import { PLAYLIST_RUN_COPY } from '@/components/playlist/playlist-run-copy'
import {
  DismissNoticeButton,
  resumeCardClass,
} from '@/components/playlist/resume-card'
import { ResumePreviewOffer } from '@/components/playlist/resume-preview-offer'
import { describeRun } from '@/components/playlist/playlist-run-presentation'
import { RunLamp } from '@/components/playlist/run-lamp'
import { buttonVariants } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { isAiCreationEnabled } from '@/lib/ai-creation'
import {
  dismissAiHomeNotice,
  shouldShowAiHomeNotice,
} from '@/lib/ai-home-notice'
import {
  readStoredAiSession,
  type StoredAiSession,
} from '@/lib/ai-session-storage'
import { AI_PATH } from '@/lib/app-routes'
import { cn } from '@/lib/utils'
import {
  isRunBusy,
  usePlaylistRunStore,
  type PlaylistRun,
} from '@/stores/playlist-run-store'

function RunResumeCard({ run }: Readonly<{ run: PlaylistRun }>) {
  const t = useT()
  const { title, action, detail, progress, lamp } = describeRun(run, t)
  const busy = isRunBusy(run)
  const activeProgress =
    run.status.phase === 'active' ? run.status.progress : null

  return (
    <section aria-label={t('runStatus.label')} className={resumeCardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="flex items-start gap-2.5 type-heading text-ink">
            <span className="flex h-6 items-center">
              <RunLamp state={lamp} />
            </span>
            {t(title)}
          </h2>
          {detail ? (
            <p className="break-words type-control font-normal text-ink-secondary">
              {detail}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Link
            to={PLAYLIST_RUN_COPY[run.spec.feature].originPath}
            className={buttonVariants({ variant: 'secondary', size: 'sm' })}
          >
            {t(action)}
          </Link>
          {busy ? null : (
            <DismissNoticeButton
              onDismiss={() => usePlaylistRunStore.getState().markSeen(run.id)}
            />
          )}
        </div>
      </div>
      {progress ? (
        <GenerationProgressBar
          progress={activeProgress}
          progressLabel={t(title)}
        />
      ) : null}
    </section>
  )
}

function AiResumeCard({
  prompt,
  dismissible,
  onDismiss,
}: Readonly<{
  prompt: string
  dismissible: boolean
  onDismiss: () => void
}>) {
  const t = useT()

  return (
    <section aria-label={t('home.resumeAi')} className={resumeCardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="type-heading text-ink">{t('home.resumeAi')}</h2>
          <p className="line-clamp-2 break-words type-control font-normal text-ink-secondary">
            {prompt}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Link
            to={AI_PATH}
            className={cn(
              buttonVariants({ variant: 'secondary', size: 'sm' }),
              'shrink-0',
            )}
          >
            {t('home.resumeAiAction')}
          </Link>
          {dismissible ? <DismissNoticeButton onDismiss={onDismiss} /> : null}
        </div>
      </div>
    </section>
  )
}

export function ResumeCreation() {
  const run = usePlaylistRunStore((state) => state.run)
  const hasResumeOffer = usePlaylistRunStore((state) => state.resumeOffer !== null)
  const [aiSession, setAiSession] = useState<StoredAiSession | null>(() =>
    isAiCreationEnabled() ? readStoredAiSession() : null,
  )
  const resumableRun = run && (isRunBusy(run) || !run.seen) ? run : null
  const showAiNotice = shouldShowAiHomeNotice(aiSession)
  const aiPrompt = showAiNotice ? aiSession.prompt.trim() : null
  const aiDismissible =
    !aiSession?.homeNotice || aiSession.homeNotice.kind === 'preview'

  if (!resumableRun && !aiPrompt && !hasResumeOffer) {
    return null
  }

  return (
    <div className="space-y-3">
      <ResumePreviewOffer />
      {resumableRun ? <RunResumeCard run={resumableRun} /> : null}
      {aiPrompt ? (
        <AiResumeCard
          prompt={aiPrompt}
          dismissible={aiDismissible}
          onDismiss={() => setAiSession(dismissAiHomeNotice())}
        />
      ) : null}
    </div>
  )
}
