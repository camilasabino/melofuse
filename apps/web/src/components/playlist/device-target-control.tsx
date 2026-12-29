import { ChevronDown, ExternalLink, RefreshCw } from 'lucide-react'
import type { PlaybackDeviceDto } from '@melofuse/contracts'
import { Button, buttonVariants } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import type { PlaybackDevices } from '@/hooks/use-playback-devices'
import { useT } from '@/i18n/use-t'
import { ApiError, getApiErrorMessage } from '@/lib/api-error'
import { cn, fieldFocus } from '@/lib/utils'

type Translate = ReturnType<typeof useT>

export function OpenSpotifyLink({ href }: Readonly<{ href: string }>) {
  const t = useT()
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ size: 'sm', variant: 'secondary' })}
    >
      <ExternalLink className="size-3.5" />
      {t('create.openSpotify')}
      <span className="sr-only">{t('common.opensNewTab')}</span>
    </a>
  )
}

function DeviceRefreshButton({
  busy,
  onRefresh,
}: Readonly<{ busy: boolean; onRefresh: () => void }>) {
  const t = useT()
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      // Not `disabled`: that would drop keyboard focus while the read runs.
      aria-disabled={busy || undefined}
      className="aria-disabled:cursor-progress aria-disabled:text-ink-secondary"
      onClick={onRefresh}
    >
      <RefreshCw
        aria-hidden
        className={cn('size-3.5', busy && 'animate-spin motion-reduce:animate-none')}
      />
      {t(busy ? 'preview.deviceRefreshing' : 'preview.deviceRefresh')}
    </Button>
  )
}

function deviceListErrorMessage(error: unknown, t: Translate): string {
  // The PLAYBACK_FAILED copy is about starting a song, not about listing devices.
  if (error instanceof ApiError && error.code === 'PLAYBACK_FAILED') {
    return t('preview.deviceLoadError')
  }
  return getApiErrorMessage(error, t, 'preview.deviceLoadError')
}

function deviceOptionLabel(device: PlaybackDeviceDto, t: Translate): string {
  if (device.isRestricted) {
    return `${device.name} · ${t('preview.deviceRestricted')}`
  }
  return device.isActive
    ? `${device.name} · ${t('preview.deviceActive')}`
    : device.name
}

function DeviceRefreshStatus({
  phase,
  loadError,
  refreshError,
}: Readonly<{
  phase: PlaybackDevices['refreshPhase']
  loadError: unknown
  refreshError: unknown
}>) {
  const t = useT()

  function content() {
    if (phase === 'pending') {
      return <span className="sr-only">{t('preview.deviceRefreshing')}</span>
    }
    if (refreshError) {
      return (
        <span className="mt-2 block text-support text-warning">
          {deviceListErrorMessage(refreshError, t)}
        </span>
      )
    }
    // Already on screen above: repeated here only so a failed retry is announced.
    if (phase === 'failed' && loadError) {
      return <span className="sr-only">{deviceListErrorMessage(loadError, t)}</span>
    }
    if (phase === 'succeeded') {
      return (
        <span className="mt-2 block text-fine text-ink-secondary">
          {t('preview.deviceRefreshed')}
        </span>
      )
    }
    return null
  }

  return <output className="block">{content()}</output>
}

export function DeviceTargetControl({
  playback,
  selectId,
  openSpotifyHref,
}: Readonly<{
  playback: PlaybackDevices
  selectId: string
  openSpotifyHref: string
}>) {
  const t = useT()
  const { devices, resolution, device, loadError, refreshError, isRefreshing } =
    playback

  if (playback.isLoading) {
    return (
      <p className="flex items-center gap-2 text-fine text-ink-secondary">
        <Spinner size="sm" />
        {t('preview.deviceLoading')}
      </p>
    )
  }

  const isEmpty = !loadError && devices.length === 0
  const hasDevices = !loadError && devices.length > 0
  const onlyRestricted = hasDevices && resolution.status === 'none'

  // One tree for every state, so the refresh button stays mounted and focused.
  return (
    <div>
      <div className="space-y-2">
        {loadError ? (
          <p className="text-support text-warning">
            {deviceListErrorMessage(loadError, t)}
          </p>
        ) : null}
        {isEmpty ? (
          <p className="text-support text-warning">{t('preview.deviceEmpty')}</p>
        ) : null}
        <div className={cn('flex flex-wrap gap-2', hasDevices ? 'items-end' : 'items-start')}>
          {hasDevices ? (
            <div className="min-w-[12rem] flex-1 sm:max-w-xs">
              <Label htmlFor={selectId}>{t('preview.deviceLabel')}</Label>
              <div className="relative mt-1">
                <select
                  id={selectId}
                  value={device?.id ?? ''}
                  onChange={(event) => {
                    if (event.target.value) {
                      playback.prefer(event.target.value)
                    }
                  }}
                  className={cn(
                    'pit flex h-11 w-full min-w-0 appearance-none rounded-control pr-10 pl-3 text-support text-ink',
                    fieldFocus,
                  )}
                >
                  {device ? null : (
                    <option value="">
                      {t(
                        onlyRestricted
                          ? 'preview.deviceUnavailable'
                          : 'preview.deviceSelectPlaceholder',
                      )}
                    </option>
                  )}
                  {devices.map((option) => (
                    <option
                      key={option.id}
                      value={option.id}
                      disabled={option.isRestricted}
                    >
                      {deviceOptionLabel(option, t)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-secondary"
                />
              </div>
            </div>
          ) : null}
          {isEmpty ? <OpenSpotifyLink href={openSpotifyHref} /> : null}
          <DeviceRefreshButton busy={isRefreshing} onRefresh={playback.refresh} />
        </div>
        {hasDevices && resolution.status === 'needs_selection' ? (
          <p className="text-fine text-ink-secondary">
            {t('preview.deviceSelectNeeded')}
          </p>
        ) : null}
        {onlyRestricted ? (
          <div className="space-y-2">
            <p className="text-support text-warning">
              {t('preview.deviceAllRestricted')}
            </p>
            <OpenSpotifyLink href={openSpotifyHref} />
          </div>
        ) : null}
      </div>
      <DeviceRefreshStatus
        phase={playback.refreshPhase}
        loadError={loadError}
        refreshError={refreshError}
      />
    </div>
  )
}
