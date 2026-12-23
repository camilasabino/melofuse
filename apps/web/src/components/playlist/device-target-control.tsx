import { ExternalLink, RefreshCw } from 'lucide-react'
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

function DeviceRefreshButton({ onRefresh }: Readonly<{ onRefresh: () => void }>) {
  const t = useT()
  return (
    <Button type="button" size="sm" variant="outline" onClick={onRefresh}>
      <RefreshCw className="size-3.5" />
      {t('preview.deviceRefresh')}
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
  const { devices, resolution, device, loadError, refreshError } = playback

  if (playback.isLoading) {
    return (
      <p className="flex items-center gap-2 text-fine text-ink-muted">
        <Spinner size="sm" />
        {t('preview.deviceLoading')}
      </p>
    )
  }

  if (loadError) {
    return (
      <div className="space-y-2">
        <p className="text-support text-warning">
          {deviceListErrorMessage(loadError, t)}
        </p>
        <DeviceRefreshButton onRefresh={playback.refresh} />
      </div>
    )
  }

  if (devices.length === 0) {
    return (
      <div className="space-y-2">
        <p className="text-support text-warning">{t('preview.deviceEmpty')}</p>
        <div className="flex flex-wrap gap-2">
          <OpenSpotifyLink href={openSpotifyHref} />
          <DeviceRefreshButton onRefresh={playback.refresh} />
        </div>
      </div>
    )
  }

  const onlyRestricted = resolution.status === 'none'

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[12rem] flex-1 sm:max-w-xs">
          <Label htmlFor={selectId}>{t('preview.deviceLabel')}</Label>
          <select
            id={selectId}
            value={device?.id ?? ''}
            onChange={(event) => {
              if (event.target.value) {
                playback.prefer(event.target.value)
              }
            }}
            className={cn(
              'mt-1 flex h-9 w-full min-w-0 rounded-control border border-control bg-field px-3 text-support text-ink transition-[border-color,box-shadow] duration-150 hover:border-control-hover',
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
        </div>
        <DeviceRefreshButton onRefresh={playback.refresh} />
      </div>
      {resolution.status === 'needs_selection' ? (
        <p className="text-fine text-ink-muted">{t('preview.deviceSelectNeeded')}</p>
      ) : null}
      {onlyRestricted ? (
        <div className="space-y-2">
          <p className="text-support text-warning">
            {t('preview.deviceAllRestricted')}
          </p>
          <OpenSpotifyLink href={openSpotifyHref} />
        </div>
      ) : null}
      {refreshError ? (
        <output className="block text-support text-warning">
          {deviceListErrorMessage(refreshError, t)}
        </output>
      ) : null}
    </div>
  )
}
