import {
  supportedSelectionFilters,
  type PlaylistKind,
  type SelectionFilters,
  type TrackOrderMode,
} from '@melofuse/contracts'
import {
  ORDER_OPTIONS,
  selectionFilterLabels,
} from '@/components/playlist/generation-options'
import { useT } from '@/i18n/use-t'

export function useAdvancedSummary(
  kind: PlaylistKind,
  filters: SelectionFilters,
  orderMode: TrackOrderMode,
  maxArtists?: number | null,
): string {
  const t = useT()
  const filterLabels = selectionFilterLabels(
    supportedSelectionFilters(kind, filters),
    t,
  )
  const order = ORDER_OPTIONS.find((option) => option.value === orderMode)

  return [
    filterLabels.length > 0 ? filterLabels.join(' · ') : t('create.noFilters'),
    order ? t('create.orderSummary', { order: t(order.labelKey) }) : null,
    maxArtists ? t('discover.maxArtists.value', { count: maxArtists }) : null,
  ]
    .filter(Boolean)
    .join(' · ')
}
