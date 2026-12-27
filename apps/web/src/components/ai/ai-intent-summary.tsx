import type { ReactNode, RefObject } from 'react'
import {
  supportsSelectionFilter,
  type AiIntentSummary as AiIntentSummaryDto,
} from '@melofuse/contracts'
import { Handwritten } from '@/components/brand/handwritten'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { FactRows, type RecipeSummaryItem } from '@/components/playlist/recipe-summary'
import { useT } from '@/i18n/use-t'
import { MOOD_LABEL_KEYS } from './ai-copy'
import { preferenceFacts, selectionFacts, sizeFacts } from './ai-criteria-facts'
import { artistLimitSummaryText } from './ai-artist-limit'
import { intentSeedTracks, isDiscoverPlaylistKind } from './ai-intent-seeds'
import { AiMoodNotApplied } from './ai-mood-not-applied'
import { AiUnusedConstraints } from './ai-unused-constraints'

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
): RecipeSummaryItem[] {
  const { releaseRange, excludeLive } = intent.filters
  const filters = {
    region: supportsSelectionFilter(intent.kind, 'region') ? intent.filters.region : null,
    femaleVocals:
      supportsSelectionFilter(intent.kind, 'femaleVocals') && intent.filters.femaleVocals,
    releaseRange,
    excludeLive,
  }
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
    ...selectionFacts(filters, t),
    ...(intent.mood && !intent.moodNotAppliedReason
      ? [{ label: t('ai.summary.mood'), value: t(MOOD_LABEL_KEYS[intent.mood]) }]
      : []),
    ...sizeFacts(intent, t),
    ...(intent.maxArtists === undefined
      ? []
      : [
          {
            label: t('library.recipeMaxArtists'),
            value: artistLimitSummaryText(intent, intent.maxArtists, t),
          },
        ]),
    ...preferenceFacts(intent, t),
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
            <p className="text-support text-ink-secondary">{t(contextSubtitleKey)}</p>
          ) : null}
        </header>

        {items.length > 0 ? (
          <FactRows items={items} />
        ) : null}

        {isDiscoverPlaylistKind(intent.kind) ? (
          <p className="text-support text-ink-secondary">
            {t(
              intent.kind === 'discover_artist'
                ? 'ai.summary.referenceArtistsNotIncluded'
                : 'ai.summary.referenceSongsNotIncluded',
            )}
          </p>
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
