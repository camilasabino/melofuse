import type { TrackDto } from '@melofuse/contracts'
import { CircleAlert, RotateCw } from 'lucide-react'
import { SpotifyIcon } from '@/components/brand/spotify-mark'
import { EqualizerBars } from '@/components/playlist/equalizer-bars'
import { buttonVariants } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { trackSpotifyUrl } from '@/lib/spotify-links'
import { cn, focusRing } from '@/lib/utils'

export type EmbedCoverState = 'loading' | 'stalled' | 'failed' | 'needs-reload'

function CoverActions({
  track,
  label,
  onPress,
  isCompact,
}: Readonly<{
  track: TrackDto
  label: string
  onPress: () => void
  isCompact: boolean
}>) {
  const t = useT()
  const spotifyUrl = trackSpotifyUrl(track)

  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={onPress}
        title={label}
        className={cn(
          'metal-cap inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 pb-0.5 text-support font-medium hover:brightness-110',
          focusRing,
        )}
      >
        <RotateCw aria-hidden className="size-4" />
        <span
          className={cn(
            '@max-[19rem]/embed-cover:sr-only',
            isCompact && 'low-cover:@max-[24rem]/embed-cover:sr-only',
          )}
        >
          {label}
        </span>
      </button>
      {spotifyUrl ? (
        <a
          href={spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={t('preview.openInSpotify')}
          className={cn(
            buttonVariants({ size: 'sm', variant: 'outline' }),
            'low-cover:size-11 low-cover:px-0 @max-[24rem]/embed-cover:size-11 @max-[24rem]/embed-cover:px-0',
          )}
        >
          <SpotifyIcon />
          <span className="low-cover:sr-only @max-[24rem]/embed-cover:sr-only">
            {t('preview.openInSpotify')}
          </span>
          <span className="sr-only">{t('common.opensNewTab')}</span>
        </a>
      ) : null}
    </div>
  )
}

export function PlayerEmbedCover({
  track,
  state,
  onRetry,
  onReload,
}: Readonly<{
  track: TrackDto
  state: EmbedCoverState
  onRetry: () => void
  onReload: () => void
}>) {
  const t = useT()
  const needsReload = state === 'needs-reload'
  const hasFailed = needsReload || state === 'failed'

  let detail: string | null = null
  if (needsReload) {
    detail = t('preview.embedReloadHint', { track: track.name })
  } else if (hasFailed) {
    detail = t('preview.embedFailedHint', { track: track.name })
  } else if (state === 'stalled') {
    detail = t('preview.embedSlow')
  }

  return (
    <div className="embed-cover" data-embed-cover={state}>
      <div
        className={cn(
          'flex size-full justify-center gap-3 px-4 low-cover:items-center low-cover:px-3 tall-cover:flex-col tall-cover:items-center tall-cover:text-center',
          hasFailed && 'low-cover:flex-col low-cover:gap-1.5 low-cover:text-center tall-cover:gap-2',
        )}
      >
        <div
          className={cn(
            'flex min-w-0 items-center gap-3 tall-cover:flex-col tall-cover:gap-2',
            hasFailed && 'low-cover:gap-2 tall-cover:gap-1.5',
          )}
        >
          {hasFailed ? (
            <CircleAlert aria-hidden className="size-5 shrink-0 text-danger" />
          ) : (
            <EqualizerBars className="m-1 scale-150 text-ink-secondary" />
          )}
          <div className="min-w-0">
            <p className={cn('text-support font-medium text-ink', hasFailed && 'low-cover:text-fine')}>
              {t(hasFailed ? 'preview.embedFailed' : 'preview.embedLoading')}
            </p>
            {detail ? (
              <p className="line-clamp-2 text-fine text-ink-secondary low-cover:sr-only">
                {detail}
              </p>
            ) : null}
          </div>
        </div>
        {state === 'loading' ? null : (
          <CoverActions
            track={track}
            label={t(needsReload ? 'recovery.reload' : 'preview.retryPlay')}
            onPress={needsReload ? onReload : onRetry}
            isCompact={!hasFailed}
          />
        )}
      </div>
    </div>
  )
}
