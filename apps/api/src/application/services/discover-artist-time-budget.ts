import { DEFAULT_DISCOVER_ARTISTS } from '@/domain/constants';
import { generationElapsedMs } from './generation-cancellation';

export const DISCOVER_ARTIST_TIME_BUDGET_MS = 150_000;
const SONG_SEARCHES_PER_ARTIST = 1.3;
const SONG_CHART_MS_PER_ARTIST = 300;

/**
 * Whether adding artists would leave too little of the deadline for their songs.
 * Never true below the default artist count, which keeps those runs unchanged.
 */
export function isDiscoverArtistTimeSpent(
  resolved: number,
  msPerSearch: number,
): boolean {
  const elapsedMs = generationElapsedMs();
  if (elapsedMs === undefined || resolved < DEFAULT_DISCOVER_ARTISTS) {
    return false;
  }

  const songsMs =
    resolved *
    (SONG_SEARCHES_PER_ARTIST * msPerSearch + SONG_CHART_MS_PER_ARTIST);
  return elapsedMs + songsMs >= DISCOVER_ARTIST_TIME_BUDGET_MS;
}
