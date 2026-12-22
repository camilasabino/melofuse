import type { AiIntentSummary } from '@melofuse/contracts'
import { outcomePlaylist } from '@/lib/playlist-generation'
import type { PlaylistRun } from '@/stores/playlist-run-store'
import type { DiscoverSeedCarry, KnownArtistImage } from './discover-seed-handoff'

export type DiscoverResultSource = {
  origin: { kind: 'mix' | 'discover'; runId: number } | { kind: 'ai' }
  carry: DiscoverSeedCarry
  artists: readonly KnownArtistImage[]
}

function requestArtists(run: PlaylistRun): readonly KnownArtistImage[] {
  const { request } = run.spec
  if (request.kind === 'artist_mix') {
    return request.artists ?? []
  }
  if (request.kind === 'discover_artist' && request.artist) {
    return [request.artist]
  }
  return []
}

export function runResultSource(run: PlaylistRun | null): DiscoverResultSource | null {
  if (run?.status.phase !== 'succeeded') {
    return null
  }
  const generation = outcomePlaylist(run.status.outcome)?.generation
  if (!generation) {
    return null
  }

  const recipeArtists: KnownArtistImage[] = []
  if (generation.kind === 'artist_mix') {
    recipeArtists.push(...generation.seeds)
  }
  if (generation.kind === 'discover_artist') {
    const playlistSeeds = outcomePlaylist(run.status.outcome)?.seeds ?? []
    recipeArtists.push(
      ...playlistSeeds.filter((seed) => seed.type === 'artist'),
      generation.seed,
    )
  }

  return {
    origin: { kind: run.spec.feature, runId: run.id },
    carry: {
      popularity: generation.popularity,
      orderMode: generation.orderMode,
      filters: generation.filters,
    },
    artists: [...requestArtists(run), ...recipeArtists],
  }
}

export function aiResultSource(intent: AiIntentSummary): DiscoverResultSource {
  return {
    origin: { kind: 'ai' },
    carry: {
      popularity: intent.popularity,
      orderMode: intent.orderMode,
      filters: intent.filters,
    },
    artists: [],
  }
}
