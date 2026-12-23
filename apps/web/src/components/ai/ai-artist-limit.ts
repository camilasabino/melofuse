import type { AiIntentSummary, PlaylistKind } from '@melofuse/contracts'
import { maxArtistsValueText } from '@/components/playlist/discover-max-artists'
import type { MessageKey } from '@/i18n/messages'

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

export function supportsArtistLimit(kind: PlaylistKind): boolean {
  return kind === 'discover_artist'
}

export function artistLimitSummaryText(
  intent: AiIntentSummary,
  maxArtists: number,
  t: Translate,
): string {
  if (!supportsArtistLimit(intent.kind)) {
    return t('ai.summary.artistLimitNotUsed')
  }
  const limit = maxArtistsValueText(maxArtists, t)
  return intent.requestedMaxArtists === undefined
    ? limit
    : t('ai.summary.artistLimitAdjusted', { limit, requested: intent.requestedMaxArtists })
}
