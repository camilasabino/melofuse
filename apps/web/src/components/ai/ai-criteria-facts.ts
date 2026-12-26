import type {
  AiIntentSummary,
  AiRecognizedCriteria,
  SelectionFilters,
} from '@melofuse/contracts'
import { REGION_LABEL_KEYS } from '@/components/genres/genre-labels'
import type { RecipeSummaryItem } from '@/components/playlist/recipe-summary'
import { releaseRangeLabel } from '@/components/playlist/release-decades'
import type { useT } from '@/i18n/use-t'
import { ORDER_LABEL_KEYS, POPULARITY_LABEL_KEYS } from './ai-copy'

type Translate = ReturnType<typeof useT>

type SelectionValues = Partial<SelectionFilters>

type SizeValues = Readonly<{
  targetTrackCount?: number | null
  targetDurationMinutes?: number | null
}>

type PreferenceValues = Readonly<{
  popularity?: AiIntentSummary['popularity']
  orderMode?: AiIntentSummary['orderMode']
  excludeArtists?: AiIntentSummary['excludeArtists']
  excludeTracks?: AiIntentSummary['excludeTracks']
}>

export function selectionFacts(
  { region, femaleVocals, releaseRange, excludeLive }: SelectionValues,
  t: Translate,
): RecipeSummaryItem[] {
  return [
    ...(region ? [{ label: t('ai.summary.region'), value: t(REGION_LABEL_KEYS[region]) }] : []),
    ...(femaleVocals
      ? [{ label: t('ai.summary.vocals'), value: t('ai.summary.femaleVocals') }]
      : []),
    ...(releaseRange
      ? [{ label: t('ai.summary.era'), value: releaseRangeLabel(releaseRange, t) }]
      : []),
    ...(excludeLive
      ? [{ label: t('ai.summary.versions'), value: t('create.noLiveVersions') }]
      : []),
  ]
}

export function sizeFacts(
  { targetTrackCount = null, targetDurationMinutes = null }: SizeValues,
  t: Translate,
): RecipeSummaryItem[] {
  return [
    ...(targetTrackCount === null
      ? []
      : [{ label: t('ai.summary.songs'), value: String(targetTrackCount) }]),
    ...(targetDurationMinutes === null
      ? []
      : [
          {
            label: t('ai.summary.duration'),
            value: t('ai.summary.durationValue', { minutes: targetDurationMinutes }),
          },
        ]),
  ]
}

export function preferenceFacts(
  { popularity, orderMode, excludeArtists = [], excludeTracks = [] }: PreferenceValues,
  t: Translate,
): RecipeSummaryItem[] {
  const avoiding = [
    ...excludeArtists,
    ...excludeTracks.map((track) =>
      track.artist
        ? t('ai.summary.trackBy', { title: track.title, artist: track.artist })
        : track.title,
    ),
  ]

  return [
    ...(popularity
      ? [{ label: t('create.reach'), value: t(POPULARITY_LABEL_KEYS[popularity]) }]
      : []),
    ...(orderMode ? [{ label: t('create.order'), value: t(ORDER_LABEL_KEYS[orderMode]) }] : []),
    ...(avoiding.length > 0
      ? [{ label: t('ai.summary.avoiding'), value: avoiding.join(' · ') }]
      : []),
  ]
}

export function recognizedFacts(
  criteria: AiRecognizedCriteria,
  t: Translate,
): RecipeSummaryItem[] {
  return [
    ...selectionFacts(criteria, t),
    ...sizeFacts(criteria, t),
    ...(criteria.maxArtists === undefined
      ? []
      : [{ label: t('library.recipeMaxArtists'), value: String(criteria.maxArtists) }]),
    ...preferenceFacts(criteria, t),
  ]
}
