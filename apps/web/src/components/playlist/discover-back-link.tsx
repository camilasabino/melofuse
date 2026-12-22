import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import type { DiscoverSeedOrigin } from '@/components/playlist/discover-seed-handoff'
import { buttonVariants } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { readStoredAiSession } from '@/lib/ai-session-storage'
import { AI_PATH, MIX_PATH } from '@/lib/app-routes'
import { cn } from '@/lib/utils'
import { usePlaylistRunStore, type PlaylistRun } from '@/stores/playlist-run-store'

function isMixResultAvailable(run: PlaylistRun | null, runId: number): boolean {
  return (
    run?.id === runId &&
    run.spec.feature === 'mix' &&
    run.status.phase === 'succeeded' &&
    run.status.spotify?.save.phase !== 'expired'
  )
}

export function DiscoverBackLink({
  origin,
}: Readonly<{ origin: DiscoverSeedOrigin | null }>) {
  const t = useT()
  const run = usePlaylistRunStore((state) => state.run)

  if (!origin) {
    return null
  }
  const isAvailable =
    origin.kind === 'mix'
      ? isMixResultAvailable(run, origin.runId)
      : readStoredAiSession() !== null
  if (!isAvailable) {
    return null
  }

  return (
    <Link
      to={origin.kind === 'mix' ? MIX_PATH : AI_PATH}
      className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }), '-ms-3 min-h-10')}
    >
      <ArrowLeft aria-hidden className="size-4" />
      {t(origin.kind === 'mix' ? 'discoverFrom.backToMix' : 'discoverFrom.backToAi')}
    </Link>
  )
}
