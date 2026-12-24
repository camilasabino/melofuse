import type { ReactNode, RefObject } from 'react'
import {
  supportsSelectionFilter,
  type AiIntentSummary as AiIntentSummaryDto,
} from '@melofuse/contracts'
import { Handwritten } from '@/components/brand/handwritten'
import { REGION_LABEL_KEYS, useGenreLabel } from '@/components/genres/genre-labels'
import { releaseRangeLabel } from '@/components/playlist/release-decades'
import { useT } from '@/i18n/use-t'
import {
  MOOD_LABEL_KEYS,
  ORDER_LABEL_KEYS,
  POPULARITY_LABEL_KEYS,
} from './ai-copy'
import { artistLimitSummaryText } from './ai-artist-limit'
import { intentSeedTracks, isDiscoverPlaylistKind } from './ai-intent-seeds'
import { AiMoodNotApplied } from './ai-mood-not-applied'
import { AiUnusedConstraints } from './ai-unused-constraints'

type IntentFact = Readonly<{ label: string; value: string }>

type AiIntentSummaryProps = Readonly<{
  intent: AiIntentSummaryDto
  variant?: 'review' | 'context'
  isPublished?: boolean
  headingRef?: RefObject<HTMLHeadingElement | null>
  footer?: ReactNode
}>

function recipeItems(
  intent: AiIntentSummaryDto,
  t: ReturnType<typeof useT>,
  genreLabel: ReturnType<typeof useGenreLabel>,
): IntentFact[] {
  const excludedTracks = intent.excludeTracks.map((track) =>
    track.artist
      ? t('ai.summary.trackBy', { title: track.title, artist: track.artist })
      : track.title,
  )
  const avoiding = [...intent.excludeArtists, ...excludedTracks]
  const region = supportsSelectionFilter(intent.kind, 'region') ? intent.filters.region : null
  const femaleVocals =
    supportsSelectionFilter(intent.kind, 'femaleVocals') && intent.filters.femaleVocals
  const { releaseRange, excludeLive } = intent.filters
  const seeds =
    intent.artists.length > 0
      ? intent.artists
      : intentSeedTracks(intent).map((track) =>
          track.artist
            ? t('ai.summary.trackBy', { title: track.title, artist: track.artist })
            : track.title,
        )
  const seedLabelKey = isDiscoverPlaylistKind(intent.kind)
    ? 'ai.summary.similarTo'
    : 'ai.summary.basedOn'

  return [
    ...(seeds.length > 0 ? [{ label: t(seedLabelKey), value: seeds.join(' · ') }] : []),
    ...(intent.genres.length > 0
      ? [
          {
            label: t('ai.summary.genres'),
            value: intent.genres.map((name) => genreLabel({ name })).join(' · '),
          },
        ]
      : []),
    ...(region
      ? [{ label: t('ai.summary.region'), value: t(REGION_LABEL_KEYS[region]) }]
      : []),
    ...(femaleVocals
      ? [{ label: t('ai.summary.vocals'), value: t('ai.summary.femaleVocals') }]
      : []),
    ...(releaseRange
      ? [{ label: t('ai.summary.era'), value: releaseRangeLabel(releaseRange, t) }]
      : []),
    ...(excludeLive
      ? [{ label: t('ai.summary.versions'), value: t('create.noLiveVersions') }]
      : []),
    ...(intent.mood && !intent.moodNotAppliedReason
      ? [{ label: t('ai.summary.mood'), value: t(MOOD_LABEL_KEYS[intent.mood]) }]
      : []),
    ...(intent.targetTrackCount !== null
      ? [{ label: t('ai.summary.songs'), value: String(intent.targetTrackCount) }]
      : []),
    ...(intent.targetDurationMinutes !== null
      ? [
          {
            label: t('ai.summary.duration'),
            value: t('ai.summary.durationValue', { minutes: intent.targetDurationMinutes }),
          },
        ]
      : []),
    ...(intent.maxArtists === undefined
      ? []
      : [
          {
            label: t('library.recipeMaxArtists'),
            value: artistLimitSummaryText(intent, intent.maxArtists, t),
          },
        ]),
    ...(intent.popularity
      ? [{ label: t('create.reach'), value: t(POPULARITY_LABEL_KEYS[intent.popularity]) }]
      : []),
    ...(intent.orderMode
      ? [{ label: t('create.order'), value: t(ORDER_LABEL_KEYS[intent.orderMode]) }]
      : []),
    ...(avoiding.length > 0
      ? [{ label: t('ai.summary.avoiding'), value: avoiding.join(' · ') }]
      : []),
  ]
}

export function AiIntentSummary({
  intent,
  variant = 'review',
  isPublished = false,
  headingRef,
  footer,
}: AiIntentSummaryProps) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const isContext = variant === 'context'
  const contextSubtitleKey = isPublished
    ? 'ai.summary.contextSubtitlePublished'
    : 'ai.summary.contextSubtitle'
  const items = recipeItems(intent, t, genreLabel)

  return (
    <section aria-labelledby="ai-summary-title" className="min-w-0 space-y-5">
      <div className="answer-sheet space-y-4">
        <header className="space-y-1">
          <h2
            id="ai-summary-title"
            ref={headingRef}
            tabIndex={-1}
            className="answer-title"
          >
            <Handwritten>{t('ai.summary.title')}</Handwritten>
          </h2>
          {isContext ? (
            <p className="text-support text-ink-muted">{t(contextSubtitleKey)}</p>
          ) : null}
        </header>

        {items.length > 0 ? (
          <dl className="answer-facts">
            {items.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-support text-ink-secondary">{label}</dt>
                <dd className="m-0 text-ink">
                  <Handwritten>{value}</Handwritten>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {isDiscoverPlaylistKind(intent.kind) ? (
          <p className="text-support text-ink-muted">{t('ai.summary.picksNotIncluded')}</p>
        ) : null}

        <div className="answer-asides empty:hidden">
          {intent.mood && intent.moodNotAppliedReason ? (
            <AiMoodNotApplied
              mood={intent.mood}
              reason={intent.moodNotAppliedReason}
              isPublished={isPublished}
            />
          ) : null}

          {intent.unmetConstraints.length > 0 ? (
            <AiUnusedConstraints
              title={t('ai.summary.unmet')}
              constraints={intent.unmetConstraints}
            />
          ) : null}
        </div>
      </div>
      {footer}
    </section>
  )
}
