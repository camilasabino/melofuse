import { useEffect, useRef } from 'react'
import { OpenSpotifyLink } from '@/components/playlist/device-target-control'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'

export function DevicePlayFeedback({
  status,
  revealStatus,
  error,
  openSpotifyHref,
  retrying,
  onRetry,
}: Readonly<{
  status: string | null
  revealStatus: boolean
  error: string | null
  openSpotifyHref: string
  retrying: boolean
  onRetry: (() => void) | null
}>) {
  const t = useT()
  const feedbackRef = useRef<HTMLOutputElement>(null)

  // A failed row far down the list, or a send from above the device, would otherwise
  // show nothing on screen.
  useEffect(() => {
    if (error || (revealStatus && status)) {
      feedbackRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [error, revealStatus, status])

  // The live region stays mounted while empty so screen readers announce changes.
  return (
    <output ref={feedbackRef} className="block scroll-below-header-[6rem] scroll-mb-3">
      {error ? (
        <div className="space-y-2 pt-3">
          <p className="text-support text-warning">{error}</p>
          <div className="flex flex-wrap items-start gap-2">
            <OpenSpotifyLink href={openSpotifyHref} />
            {onRetry ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                loading={retrying}
                onClick={onRetry}
              >
                {t('preview.retryPlay')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      {!error && status ? (
        <p className="pt-3 text-support text-ink-secondary">{status}</p>
      ) : null}
    </output>
  )
}
