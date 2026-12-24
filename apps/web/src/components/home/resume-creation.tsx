import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CassetteLabel } from '@/components/brand/cassette'
import { GenerationProgressBar } from '@/components/playlist/generation-progress-bar'
import { PLAYLIST_RUN_COPY } from '@/components/playlist/playlist-run-copy'
import { ResumePreviewOffer } from '@/components/playlist/resume-preview-offer'
import { ResumeStrip, resumeKeyClass } from '@/components/playlist/resume-strip'
import { describeRun } from '@/components/playlist/playlist-run-presentation'
import type { RunLampState } from '@/components/playlist/run-lamp'
import { useMinutesUntil } from '@/hooks/use-minutes-until'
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
import { timeLeftMessage } from '@/lib/time-left'
import {
  isRunBusy,
  usePlaylistRunStore,
  type PlaylistRun,
} from '@/stores/playlist-run-store'

const CASSETTE_BY_LAMP: Partial<Record<RunLampState, 'way' | 'dead'>> = {
  saved: 'way',
  expired: 'dead',
}

function runCassette(run: PlaylistRun, lamp: RunLampState): CassetteLabel {
  const label = CASSETTE_BY_LAMP[lamp] ?? 'raw'
  return label === 'way' ? run.spec.feature : label
}

function unsavedExpiry(run: PlaylistRun, lamp: RunLampState): string {
  return lamp === 'ready' &&
    run.status.phase === 'succeeded' &&
    run.status.outcome.mode === 'spotify'
    ? run.status.outcome.preview.expiresAt
    : ''
}

function RunResumeStrip({ run }: Readonly<{ run: PlaylistRun }>) {
  const t = useT()
  const { title, action, detail, progress, lamp } = describeRun(run, t)
  const timeLeft = timeLeftMessage(useMinutesUntil(unsavedExpiry(run, lamp)), t)
  const activeProgress =
    run.status.phase === 'active' ? run.status.progress : null

  return (
    <ResumeStrip
      label={t('runStatus.label')}
      title={t(title)}
      detail={[timeLeft, detail].filter(Boolean).join(' · ') || null}
      lamp={lamp}
      cassette={runCassette(run, lamp)}
      rightReelShare={(activeProgress?.percent ?? 0) / 100}
      action={
        <Link
          to={PLAYLIST_RUN_COPY[run.spec.feature].originPath}
          className={resumeKeyClass}
        >
          {t(action)}
        </Link>
      }
      onDismiss={
        isRunBusy(run)
          ? undefined
          : () => usePlaylistRunStore.getState().markSeen(run.id)
      }
    >
      {progress ? (
        <GenerationProgressBar
          progress={activeProgress}
          progressLabel={t(title)}
        />
      ) : null}
    </ResumeStrip>
  )
}

export function ResumeCreation() {
  const t = useT()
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
      {resumableRun ? <RunResumeStrip run={resumableRun} /> : null}
      {aiPrompt ? (
        <ResumeStrip
          label={t('home.resumeAi')}
          title={t('home.resumeAi')}
          detail={aiPrompt}
          action={
            <Link to={AI_PATH} className={resumeKeyClass}>
              {t('home.resumeAiAction')}
            </Link>
          }
          onDismiss={
            aiDismissible
              ? () => setAiSession(dismissAiHomeNotice())
              : undefined
          }
        />
      ) : null}
    </div>
  )
}
