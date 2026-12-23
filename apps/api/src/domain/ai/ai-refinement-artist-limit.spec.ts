import type { TrackOrderMode } from '@melofuse/contracts';
import { Track } from '@/domain/track/track.entity';
import { ArtistId } from '@/domain/value-objects/artist-id.vo';
import { TrackId } from '@/domain/value-objects/track-id.vo';
import { appliedArtistLimit, distinctArtistCount } from './ai-artist-limit';
import type { AiIntent } from './ai-intent';
import {
  assembleRefinementCandidate,
  type AiRefinementArrangement,
  type AiRefinementStrategy,
} from './ai-refinement-candidate';
import { resolvePreservation } from './ai-refinement-preservation';

const RUNS = 3_000;
const ARTISTS = Array.from({ length: 20 }, (_, index) => `Artist ${index}`);
const ORDER_MODES: TrackOrderMode[] = ['random', 'artist', 'title'];

/** Deterministic linear congruential generator, so a failing run is replayable. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

function scenario(seed: number) {
  const random = seeded(seed);
  const int = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));
  const pick = <T>(items: readonly T[]): T => items[int(0, items.length - 1)];

  const tracks = (prefix: string, count: number, artistPool: number) =>
    Array.from({ length: count }, (_, index) => {
      const artist = ARTISTS[int(0, artistPool - 1)];
      return Track.create({
        id: TrackId.create(`${prefix}-${index}`),
        name: `Song ${prefix}-${int(0, 99)}-${index}`,
        artistId: ArtistId.create(artist),
        artistName: artist,
        durationMs: int(2, 6) * 60_000,
        popularity: 50,
        uri: `spotify:track:${prefix}-${index}`,
      });
    });

  const currentTracks = tracks('current', int(1, 30), int(1, 20));
  const generatedTracks = tracks('new', int(0, 30), int(1, 20));
  const intent: AiIntent = {
    kind: 'discover_artist',
    artists: ['Seed'],
    genres: [],
    seedTracks: [],
    filters: {
      region: null,
      femaleVocals: false,
      releaseRange: null,
      excludeLive: false,
    },
    targetTrackCount: random() < 0.5 ? int(1, 50) : null,
    targetDurationMinutes: random() < 0.3 ? int(10, 180) : null,
    mood: null,
    popularity: null,
    orderMode: null,
    excludeArtists: random() < 0.2 ? [pick(ARTISTS)] : [],
    excludeTracks: [],
    unsupportedConstraints: [],
    maxArtists: int(2, 15),
  };
  const preservation = {
    firstTracks: random() < 0.3 ? int(1, currentTracks.length) : null,
    positions: Array.from({ length: int(0, 3) }, () =>
      int(1, currentTracks.length),
    ),
    artists: random() < 0.2 ? [pick(currentTracks).artistName] : [],
  };
  const strategy = pick<AiRefinementStrategy>([
    { kind: 'transform' },
    { kind: 'retain_and_fill', droppedArtists: [] },
    { kind: 'regenerate' },
  ]);
  const arrangement = pick<AiRefinementArrangement>(['keep', ...ORDER_MODES]);

  return {
    currentTracks,
    generatedTracks,
    intent,
    preservation,
    strategy,
    arrangement,
    random,
  };
}

describe('the artist limit on any refinement candidate', () => {
  it('is never exceeded, with preserved songs in place', () => {
    let assembled = 0;
    let preserving = 0;

    for (let seed = 1; seed <= RUNS; seed += 1) {
      const input = scenario(seed);
      const resolved = resolvePreservation({
        tracks: input.currentTracks,
        preservation: input.preservation,
        intent: input.intent,
      });
      if (resolved.status !== 'resolved') {
        continue;
      }
      const candidate = assembleRefinementCandidate({
        ...input,
        preservedPositions: resolved.positions,
      });
      if (candidate.status !== 'assembled') {
        continue;
      }
      const limit = appliedArtistLimit(input.intent);

      if (limit !== null) {
        expect([seed, distinctArtistCount(candidate.tracks) <= limit]).toEqual([
          seed,
          true,
        ]);
      }
      for (const position of resolved.positions) {
        expect(candidate.tracks[position - 1]).toBe(
          input.currentTracks[position - 1],
        );
      }
      assembled += 1;
      preserving += resolved.positions.length > 0 ? 1 : 0;
    }

    expect(assembled).toBeGreaterThan(RUNS / 3);
    expect(preserving).toBeGreaterThan(RUNS / 10);
  });
});
