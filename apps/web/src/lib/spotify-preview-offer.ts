import type { QueryClient } from '@tanstack/react-query'
import type { LatestSpotifyPreviewDto } from '@melofuse/contracts'
import { api } from '@/lib/api'
import type { GenerationOutcome } from '@/lib/playlist-generation'
import { restoreSpotifyPreview } from '@/lib/spotify-preview-save'
import {
  readDismissedOfferId,
  rememberDismissedOffer,
  type StoredSpotifyPreview,
} from '@/lib/spotify-preview-storage'
import {
  usePlaylistRunStore,
  type PlaylistRunFeature,
} from '@/stores/playlist-run-store'

export function offerFeature(offer: LatestSpotifyPreviewDto): PlaylistRunFeature {
  const { kind } = offer.request
  return kind === 'artist_mix' || kind === 'genre_mix' ? 'mix' : 'discover'
}

export async function offerLatestPreview(): Promise<void> {
  const signal = usePlaylistRunStore.getState().beginRestore()
  let latest: LatestSpotifyPreviewDto
  try {
    latest = await api.getLatestSpotifyPreview({ signal })
  } catch {
    return
  }
  if (!signal.aborted && latest.previewId !== readDismissedOfferId()) {
    usePlaylistRunStore.getState().offerResume(latest)
  }
}

export function dismissResultOffer(result: GenerationOutcome | null): void {
  if (result?.mode === 'spotify') {
    rememberDismissedOffer(result.preview.previewId)
  }
}

export function resumePreview(
  offer: LatestSpotifyPreviewDto,
  ownerId: string,
  queryClient: QueryClient,
): Promise<void> {
  const shared = {
    ownerId,
    previewId: offer.previewId,
    expiresAt: offer.expiresAt,
    title: offer.playlist.name,
    coverOption: true,
    saveAttempted: false,
    removedPositions: [],
  }
  const { request } = offer
  const stored: StoredSpotifyPreview =
    request.kind === 'artist_mix' || request.kind === 'genre_mix'
      ? { ...shared, feature: 'mix', request }
      : { ...shared, feature: 'discover', request }

  return restoreSpotifyPreview(stored, queryClient, { seen: false })
}
