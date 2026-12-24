import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import type { LatestSpotifyPreviewDto } from '@melofuse/contracts'
import { PLAYLIST_RUN_COPY } from '@/components/playlist/playlist-run-copy'
import { ResumeStrip, resumeKeyClass } from '@/components/playlist/resume-strip'
import { Button } from '@/components/ui/button'
import { useMinutesUntil } from '@/hooks/use-minutes-until'
import { useT } from '@/i18n/use-t'
import { offerFeature, resumePreview } from '@/lib/spotify-preview-offer'
import { rememberDismissedOffer } from '@/lib/spotify-preview-storage'
import { timeLeftMessage } from '@/lib/time-left'
import { useAuthStore } from '@/stores/auth-store'
import {
  usePlaylistRunStore,
  type PlaylistRunFeature,
} from '@/stores/playlist-run-store'

function OfferCard({
  offer,
  opensRoute,
}: Readonly<{ offer: LatestSpotifyPreviewDto; opensRoute: boolean }>) {
  const t = useT()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const [isResuming, setResuming] = useState(false)
  const [hasFailed, setFailed] = useState(false)
  const minutesLeft = useMinutesUntil(offer.expiresAt)
  const hasExpired = minutesLeft === 0

  useEffect(() => {
    if (hasExpired) {
      usePlaylistRunStore.getState().withdrawResumeOffer()
    }
  }, [hasExpired])

  async function resume() {
    if (!userId) {
      return
    }
    setResuming(true)
    setFailed(false)
    await resumePreview(offer, userId, queryClient)
    if (!usePlaylistRunStore.getState().run) {
      setResuming(false)
      setFailed(true)
      return
    }
    if (opensRoute) {
      void navigate(PLAYLIST_RUN_COPY[offerFeature(offer)].originPath)
    }
  }

  function dismiss() {
    rememberDismissedOffer(offer.previewId)
    usePlaylistRunStore.getState().withdrawResumeOffer()
  }

  return (
    <ResumeStrip
      label={t('spotifyPreview.resume.title')}
      title={t('spotifyPreview.resume.title')}
      detail={[timeLeftMessage(minutesLeft, t), offer.playlist.name].filter(Boolean).join(' · ')}
      lamp="ready"
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className={resumeKeyClass}
          loading={isResuming}
          onClick={() => void resume()}
        >
          {t('spotifyPreview.resume.action')}
        </Button>
      }
      onDismiss={dismiss}
    >
      {hasFailed ? (
        <p role="alert" className="col-span-full text-support leading-relaxed text-danger">
          {t('spotifyPreview.resume.failed')}
        </p>
      ) : null}
    </ResumeStrip>
  )
}

export function ResumePreviewOffer({
  feature,
}: Readonly<{ feature?: PlaylistRunFeature }>) {
  const offer = usePlaylistRunStore((state) => state.resumeOffer)

  if (!offer || (feature && offerFeature(offer) !== feature)) {
    return null
  }
  return <OfferCard key={offer.previewId} offer={offer} opensRoute={!feature} />
}
