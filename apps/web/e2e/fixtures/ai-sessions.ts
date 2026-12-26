import type { Page, Route } from '@playwright/test'
import type {
  AiClarification,
  AiGenerationFailureDto,
  AiGenerationUnmetConstraint,
  AiIntentSummary,
  AiRefinementDto,
  AiSessionDestinationDto,
  AiSessionStateDto,
  TrackDto,
} from '@melofuse/contracts'

export const AI_REVIEW_SESSION_ID = 'visual-review-session'
export const AI_REVIEW_ACCESS_KEY = 'visual-review-key'
export const AI_REVIEW_COVER_URL = 'https://artwork.melofuse.test/cover.svg'

const EXPIRES_AT = '2099-01-01T00:00:00.000Z'
const TRACK_TITLES = [
  'Paper Satellites',
  'Glass Harbour',
  'Northbound Static',
  'The Quiet Engine',
  'Lanterns Over Tin',
  'Midnight Cartography',
  'Signal and Salt',
  'A Long Way to Blue',
  'Copper Weather',
  'Hollow Parade',
]
const SEED_ARTISTS = ['Radiohead', 'Interpol']
const REVIEW_TRACK_COUNT = 20

export const reviewIntent: AiIntentSummary = {
  kind: 'artist_mix',
  artists: ['Radiohead', 'Interpol'],
  genres: [],
  filters: { region: null, femaleVocals: false, releaseRange: null, excludeLive: false },
  seedTrack: null,
  targetTrackCount: REVIEW_TRACK_COUNT,
  targetDurationMinutes: null,
  mood: 'happy',
  moodNotAppliedReason: 'seed_not_mood_based',
  popularity: 'rarities',
  orderMode: null,
  excludeArtists: ['Coldplay'],
  excludeTracks: [],
  unmetConstraints: [],
}

export const unsupportedIntent: AiIntentSummary = {
  ...reviewIntent,
  unmetConstraints: [
    { category: 'activity', userText: 'for a long run' },
    { category: 'era', userText: 'with an early 2000s sound' },
  ],
}

export function reviewPrompt(intent: AiIntentSummary): string {
  const length = intent.targetDurationMinutes === 60 ? 'About an hour of ' : ''
  const details = [
    `${length}happy deep cuts from ${intent.artists.join(' and ')}`,
    ...(intent.targetTrackCount === null ? [] : [`${intent.targetTrackCount} songs`]),
    ...intent.excludeArtists.map((artist) => `no ${artist}`),
    ...intent.unmetConstraints.map((constraint) => constraint.userText),
  ]
  const request = details.join(', ')
  return request.charAt(0).toUpperCase() + request.slice(1)
}

export const AI_REVIEW_PROMPT = reviewPrompt(unsupportedIntent)

export const AI_CLARIFICATION_PROMPT =
  'Discover music like Radiohead, Interpol, Portishead, Blur, Pixies, The Cure and Björk'

export const clarification: AiClarification = {
  reason: 'too_many_seeds',
  seedType: 'artist',
  limit: 5,
  names: ['Radiohead', 'Interpol', 'Portishead', 'Blur', 'Pixies', 'The Cure', 'Björk'],
  unsupportedConstraints: [],
  options: [{ id: 'set_kind:artist_mix', type: 'set_kind', kind: 'artist_mix' }],
}

function syntheticTrack(index: number): TrackDto {
  const artist = SEED_ARTISTS[index % SEED_ARTISTS.length]
  const title = TRACK_TITLES[index % TRACK_TITLES.length]
  return {
    id: `visual-track-${index}`,
    name: index < TRACK_TITLES.length ? title : `${title} (Reprise ${index})`,
    artistId: `visual-artist-${index % SEED_ARTISTS.length}`,
    artistName: artist,
    artists: [{ name: artist }],
    albumName: 'Synthetic Sessions',
    durationMs: 150_000 + (index % 5) * 17_000,
    popularity: 30,
    uri: `visual:track:${index}`,
  }
}

function state(
  intent: AiIntentSummary,
  execution: AiSessionStateDto['execution'],
  destination: AiSessionDestinationDto | null = null,
): AiSessionStateDto {
  return {
    sessionId: AI_REVIEW_SESSION_ID,
    expiresAt: EXPIRES_AT,
    status: 'ready',
    intent,
    clarification: null,
    execution,
    destination,
    preservation:
      execution?.status === 'generated'
        ? { firstTracks: null, positions: [], artists: [], preservedPositions: [] }
        : null,
    refinement: null,
  }
}

export function clarificationState(): AiSessionStateDto {
  return {
    sessionId: AI_REVIEW_SESSION_ID,
    expiresAt: EXPIRES_AT,
    status: 'needs_clarification',
    intent: null,
    clarification,
    execution: null,
    destination: null,
    preservation: null,
    refinement: null,
  }
}

export function reviewedState(intent: AiIntentSummary = unsupportedIntent): AiSessionStateDto {
  return state(intent, null)
}

export function generatingState(): AiSessionStateDto {
  return state(unsupportedIntent, { status: 'generating' })
}

export function generatedState(
  options: {
    trackCount?: number
    requestedTrackCount?: number | null
    requestedMinutes?: number | null
    unmetConstraints?: AiGenerationUnmetConstraint[]
    withArtwork?: boolean
    transferAvailable?: boolean
    destination?: AiSessionDestinationDto | null
  } = {},
): AiSessionStateDto {
  const tracks = Array.from(
    { length: options.trackCount ?? REVIEW_TRACK_COUNT },
    (_, index) => syntheticTrack(index),
  )
  const defaultTrackCount = options.requestedMinutes ? null : tracks.length
  const intent: AiIntentSummary = {
    ...unsupportedIntent,
    targetTrackCount: options.requestedTrackCount ?? defaultTrackCount,
    targetDurationMinutes: options.requestedMinutes ?? null,
  }
  return state(intent, {
    status: 'generated',
    playlist: {
      name: 'Melofuse · Mix · Radiohead + Interpol',
      description: 'Made with Melofuse from Radiohead and Interpol.',
      seeds: [
        { type: 'artist', id: 'visual-seed-1', name: 'Radiohead' },
        { type: 'artist', id: 'visual-seed-2', name: 'Interpol' },
      ],
      tracks,
      ...(options.withArtwork
        ? {
            coverArtwork: {
              imageUrl: AI_REVIEW_COVER_URL,
              spotifyUrl: 'https://open.spotify.com/album/visual-review',
            },
          }
        : {}),
    },
    trackCount: tracks.length,
    durationMs: tracks.reduce((total, track) => total + track.durationMs, 0),
    unmetConstraints: options.unmetConstraints ?? [],
    transferAvailable: options.transferAvailable ?? true,
  }, options.destination ?? null)
}

export function failedState(error: AiGenerationFailureDto): AiSessionStateDto {
  return state(unsupportedIntent, { status: 'generation_failed', error })
}

export const AI_REFINEMENT_ID = 'e2e-refinement-1'
export const AI_REFINEMENT_PROMPT =
  'Make it 22 songs, without Glass Harbour or Copper Weather, keep song 5, good for studying'
export const AI_SETTINGS_ONLY_PROMPT = 'Excluir a Muse'

function proposedTrack(index: number): TrackDto {
  return {
    ...syntheticTrack(index),
    id: `visual-proposed-${index}`,
    name: `Proposed Horizon ${index}`,
  }
}

type GeneratedExecution = Extract<
  NonNullable<AiSessionStateDto['execution']>,
  { status: 'generated' }
>

function generatedExecution(sessionState: AiSessionStateDto): GeneratedExecution {
  if (sessionState.execution?.status !== 'generated') {
    throw new Error('Expected a generated session fixture')
  }
  return sessionState.execution
}

export function candidateRefinement(
  base: AiSessionStateDto = generatedState(),
  id = AI_REFINEMENT_ID,
): Extract<AiRefinementDto, { status: 'candidate_ready' }> {
  const current = generatedExecution(base)
  const intent = base.intent ?? unsupportedIntent
  const currentTracks = current.playlist.tracks
  const excludedTitles = ['Glass Harbour', 'Copper Weather']
  const excludeTracks = excludedTitles.map((title) => ({ title, artist: null }))
  const removed = currentTracks.filter((track) => excludedTitles.includes(track.name))
  const retained = currentTracks.filter((track) => !removed.includes(track))
  const pinned = currentTracks[4]
  const added = [1, 2, 3, 4].map(proposedTrack)
  const tracks = [...retained.filter((track) => track !== pinned), ...added]
  tracks.splice(4, 0, pinned)
  const durationMs = tracks.reduce((total, track) => total + track.durationMs, 0)
  return {
    id,
    status: 'candidate_ready',
    intent: {
      ...intent,
      targetTrackCount: tracks.length,
      excludeTracks: [...intent.excludeTracks, ...excludeTracks],
    },
    preservation: { firstTracks: null, positions: [5], artists: [] },
    notApplied: [{ category: 'activity', userText: 'good for studying' }],
    candidate: {
      playlist: { ...current.playlist, tracks },
      trackCount: tracks.length,
      durationMs,
      unmetConstraints: [],
    },
    diff: {
      tracks: {
        added: added.map((track) => ({
          trackId: track.id,
          position: tracks.indexOf(track) + 1,
        })),
        removed: removed.map((track) => ({
          trackId: track.id,
          position: currentTracks.indexOf(track) + 1,
        })),
        moved: [{ trackId: currentTracks[5].id, from: 6, to: 4 }],
        retainedCount: retained.length,
        replacedCount: removed.length,
        before: { trackCount: current.trackCount, durationMs: current.durationMs },
        after: { trackCount: tracks.length, durationMs },
      },
      intent: [
        { field: 'targetTrackCount', from: intent.targetTrackCount, to: tracks.length },
        { field: 'excludeTracks', added: excludeTracks, removed: [] },
      ],
      preservedPositions: [5],
    },
  }
}

export function settingsOnlyRefinement(
  base: AiSessionStateDto = generatedState(),
  id = AI_REFINEMENT_ID,
): Extract<AiRefinementDto, { status: 'candidate_ready' }> {
  const current = generatedExecution(base)
  const intent = base.intent ?? unsupportedIntent
  return {
    id,
    status: 'candidate_ready',
    intent: { ...intent, excludeArtists: [...intent.excludeArtists, 'Muse'] },
    preservation: { firstTracks: null, positions: [], artists: [] },
    notApplied: [],
    candidate: {
      playlist: current.playlist,
      trackCount: current.trackCount,
      durationMs: current.durationMs,
      unmetConstraints: current.unmetConstraints,
    },
    diff: {
      tracks: {
        added: [],
        removed: [],
        moved: [],
        retainedCount: current.trackCount,
        replacedCount: 0,
        before: { trackCount: current.trackCount, durationMs: current.durationMs },
        after: { trackCount: current.trackCount, durationMs: current.durationMs },
      },
      intent: [{ field: 'excludeArtists', added: ['Muse'], removed: [] }],
      preservedPositions: [],
    },
  }
}

export function pendingState(
  refinement: AiRefinementDto,
  base: AiSessionStateDto = generatedState(),
): AiSessionStateDto {
  return { ...base, refinement }
}

export function appliedState(
  refinement: Extract<AiRefinementDto, { status: 'candidate_ready' }>,
  base: AiSessionStateDto = generatedState(),
): AiSessionStateDto {
  const current = generatedExecution(base)
  return {
    ...base,
    intent: refinement.intent,
    execution: {
      ...current,
      playlist: refinement.candidate.playlist,
      trackCount: refinement.candidate.trackCount,
      durationMs: refinement.candidate.durationMs,
      unmetConstraints: refinement.candidate.unmetConstraints,
    },
    preservation: {
      ...refinement.preservation,
      preservedPositions: refinement.diff.preservedPositions,
    },
    refinement: null,
  }
}

export function refinementResult(refinement: AiRefinementDto) {
  return { sessionId: AI_REVIEW_SESSION_ID, expiresAt: EXPIRES_AT, refinement }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function aiAttemptUrl(action: 'generate' | 'refinements') {
  const pathname = `/api/ai/sessions/${AI_REVIEW_SESSION_ID}/${action}`
  return (url: URL): boolean => {
    const params = [...url.searchParams]
    return (
      url.pathname === pathname &&
      params.length === 1 &&
      params[0][0] === 'attemptId' &&
      UUID_PATTERN.test(params[0][1])
    )
  }
}

export async function routeAiAttempt(
  page: Page,
  action: 'generate' | 'refinements',
  handler: (route: Route) => unknown,
): Promise<void> {
  await page.route(aiAttemptUrl(action), (route) =>
    route.request().method() === 'POST' ? handler(route) : route.fallback(),
  )
}
