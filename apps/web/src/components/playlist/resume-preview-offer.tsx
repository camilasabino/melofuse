import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import type { LatestSpotifyPreviewDto } from '@melofuse/contracts'
import { PLAYLIST_RUN_COPY } from '@/components/playlist/playlist-run-copy'
import {
  DismissNoticeButton,
  resumeCardClass,
} from '@/components/playlist/resume-card'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import { onPageResume } from '@/lib/page-resume'
import { offerFeature, resumePreview } from '@/lib/spotify-preview-offer'
import { rememberDismissedOffer } from '@/lib/spotify-preview-storage'
import { useAuthStore } from '@/stores/auth-store'
import {
  usePlaylistRunStore,
  type PlaylistRunFeature,
} from '@/stores/playlist-run-store'

const AGE_REFRESH_MS = 30_000
const MINUTE_MS = 60_000

function useOfferClock(offer: LatestSpotifyPreviewDto): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    function check(): void {
      const current = Date.now()
      setNow(current)
      if (current >= Date.parse(offer.expiresAt)) {
        usePlaylistRunStore.getState().withdrawResumeOffer()
      }
    }

    check()
    const timer = window.setInterval(check, AGE_REFRESH_MS)
    const unsubscribe = onPageResume(check)
    return () => {
      window.clearInterval(timer)
      unsubscribe()
    }
  }, [offer])

  return now
}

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
  const now = useOfferClock(offer)
  const minutes = Math.max(0, Math.floor((now - Date.parse(offer.createdAt)) / MINUTE_MS))
  const age =
    minutes === 0
      ? t('spotifyPreview.resume.ageNow')
      : t(minutes === 1 ? 'spotifyPreview.resume.ageOne' : 'spotifyPreview.resume.age', {
          count: minutes,
        })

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
    <section aria-label={t('spotifyPreview.resume.title')} className={resumeCardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="type-heading text-ink">{t('spotifyPreview.resume.title')}</h2>
          <p className="break-words type-control font-normal text-ink-secondary">
            {offer.playlist.name} · {age}
          </p>
        </div>
        <div className="shrink-0">
          <DismissNoticeButton onDismiss={dismiss} />
        </div>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        loading={isResuming}
        disabled={isResuming}
        onClick={() => void resume()}
      >
        {t('spotifyPreview.resume.action')}
      </Button>
      {hasFailed ? (
        <p role="alert" className="text-support leading-relaxed text-danger">
          {t('spotifyPreview.resume.failed')}
        </p>
      ) : null}
    </section>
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
