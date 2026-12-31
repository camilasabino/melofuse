import { useEffect, useId, useRef, type ReactNode } from 'react'
import { SpotifyIcon } from '@/components/brand/spotify-mark'
import { SpotifyLimitExplanation } from '@/components/brand/spotify-limit-explanation'
import { CompactActionDock } from '@/components/layout/action-dock'
import { Button } from '@/components/ui/button'
import { panelVariants } from '@/components/ui/panel-styles'
import { useConnectSpotify } from '@/hooks/use-connect-spotify'
import { useIsWaiting } from '@/hooks/use-retry-wait'
import { useT } from '@/i18n/use-t'
import { ApiError, getApiErrorMessage, isSpotifyRateLimited } from '@/lib/api'
import { cn } from '@/lib/utils'

export const destinationCardClassName = panelVariants({
  className: 'space-y-3 p-4',
})

export const destinationKeyClassName =
  'w-full px-3 @min-[40rem]/stage:w-auto @min-[40rem]/stage:px-4.5 @min-[56rem]/stage:w-full @min-[56rem]/stage:px-3'

export type SpotifySaveFailure = Readonly<{ error: unknown }>

type SpotifySavePanelProps = Readonly<{
  isBusy: boolean
  failure: SpotifySaveFailure | null
  persistToLibrary: boolean
  disabledReason?: string | null
  blockedBy?: string | null
  retryAt?: number | null
  onSave: () => void
  children?: ReactNode
}>

function needsSpotifyReconnect(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === 'SPOTIFY_REAUTH_REQUIRED' || error.status === 401)
  )
}

export function SpotifySavePanel({
  isBusy,
  failure,
  persistToLibrary,
  disabledReason = null,
  blockedBy = null,
  retryAt = null,
  onSave,
  children,
}: SpotifySavePanelProps) {
  const t = useT()
  const connectSpotify = useConnectSpotify()
  const headingId = useId()
  const hintId = useId()
  const reasonId = useId()
  const panelRef = useRef<HTMLElement>(null)
  const reconnectRef = useRef<HTMLButtonElement>(null)
  const isWaiting = useIsWaiting(retryAt)
  const error = failure?.error
  const needsReconnect = failure !== null && needsSpotifyReconnect(error)
  const showsFailure = failure !== null && !isBusy && blockedBy === null
  const showsReconnect = needsReconnect && showsFailure
  const showsReason = Boolean(disabledReason) && !isBusy
  const describedBy = [hintId, showsReason ? reasonId : null, blockedBy]
    .filter(Boolean)
    .join(' ')

  useEffect(() => {
    if (showsReconnect) {
      reconnectRef.current?.focus()
    }
  }, [showsReconnect])

  useEffect(() => {
    if (showsFailure) {
      panelRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [showsFailure])

  return (
    <section
      ref={panelRef}
      aria-labelledby={headingId}
      className={cn(destinationCardClassName, 'max-rack:scroll-below-header-[0px]')}
    >
      <h3 id={headingId} className="text-body font-semibold text-ink">
        {t('ai.destination.spotifyTitle')}
      </h3>
      <p id={hintId} className="text-support leading-relaxed text-ink-secondary">
        {persistToLibrary
          ? t('ai.destination.spotifyHintLibrary')
          : t('ai.destination.spotifyHint')}
      </p>
      {children}
      {showsFailure ? (
        <p role="alert" className="text-support leading-relaxed text-danger">
          {needsReconnect
            ? t('ai.destination.reconnect')
            : getApiErrorMessage(error, t, 'ai.destination.failed')}
        </p>
      ) : null}
      {showsFailure && isSpotifyRateLimited(error) ? <SpotifyLimitExplanation /> : null}
      <CompactActionDock>
        {showsReconnect ? (
          <Button
            ref={reconnectRef}
            type="button"
            className={destinationKeyClassName}
            onClick={connectSpotify}
          >
            {t('nav.connectSpotify')}
          </Button>
        ) : (
          <Button
            type="button"
            className={cn('min-h-13', destinationKeyClassName)}
            loading={isBusy}
            disabled={Boolean(disabledReason) || blockedBy !== null || isWaiting}
            aria-describedby={describedBy}
            onClick={onSave}
          >
            {isBusy ? null : <SpotifyIcon surface="light" />}
            {isBusy ? t('ai.destination.saving') : t('ai.destination.save')}
          </Button>
        )}
        {showsReason ? (
          <p id={reasonId} className="text-support text-ink-secondary">
            {disabledReason}
          </p>
        ) : null}
      </CompactActionDock>
    </section>
  )
}
