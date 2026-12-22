import type { AiIntentSummary, AiTrackReference, PlaylistKind } from '@melofuse/contracts'

export function isDiscoverPlaylistKind(kind: PlaylistKind): boolean {
  return kind === 'discover_artist' || kind === 'discover_track'
}

export function intentSeedTracks(intent: AiIntentSummary): AiTrackReference[] {
  return intent.seedTrack ? [intent.seedTrack, ...(intent.additionalSeedTracks ?? [])] : []
}
