import { useEffect, useRef } from 'react'
import { OpenSpotifyLink } from '@/components/playlist/device-target-control'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'

export function DevicePlayFeedback({
  status,
  error,
  openSpotifyHref,
  retrying,
  onRetry,
}: Readonly<{
  status: string | null
  error: string | null
  openSpotifyHref: string
  retrying: boolean
  onRetry: (() => void) | null
}>) {
  const t = useT()
  const errorRef = useRef<HTMLDivElement>(null)

  // A failed row far down the list would otherwise show nothing on screen.
  useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [error])

  // The live region stays mounted while empty so screen readers announce changes.
  return (
    <output className="block">
      {error ? (
        <div ref={errorRef} className="scroll-mt-24 space-y-2 pt-3">
          <p className="text-support text-warning">{error}</p>
          <div className="flex flex-wrap gap-2">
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
