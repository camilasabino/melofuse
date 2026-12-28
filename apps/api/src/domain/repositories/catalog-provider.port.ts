import { Artist } from '@/domain/artist/artist.entity';
import { Track } from '@/domain/track/track.entity';

export const CATALOG_PROVIDER_FACTORY = 'CATALOG_PROVIDER_FACTORY' as const;

export const CATALOG_MATCH_SEARCH_LIMIT = 10;

export interface SearchTracksOptions {
  limit?: number;
  offset?: number;
}

export interface ResolveTrackOptions {
  /** When set, only accept Spotify tracks that include this artist. */
  artistId?: string;
  /** Called when a `null` answer does not prove the track is missing. */
  onInconclusiveMiss?: () => void;
}

/** Keyed by the id asked for, which a relinked track does not keep. */
export interface CatalogLookup<T> {
  found: ReadonlyMap<string, T>;
  /** Ids that could not be read. An id in neither map does not exist. */
  failed: ReadonlyMap<string, Error>;
}

export interface CatalogProviderPort {
  searchArtists(query: string, limit?: number): Promise<Artist[]>;

  searchTracks(query: string, options?: SearchTracksOptions): Promise<Track[]>;

  /**
   * Resolve a specific artist+track title to a Spotify track (precise search).
   * Preferred over paginated artist search for catalog charts from Last.fm.
   */
  resolveTrack(
    artistName: string,
    trackName: string,
    options?: ResolveTrackOptions,
  ): Promise<Track | null>;

  /**
   * Fails as a whole when any artist cannot be read or does not exist.
   * `omitAbsent` leaves out the latter, for a caller that rejects them itself.
   */
  getArtistsByIds(
    ids: string[],
    options?: { omitAbsent?: boolean },
  ): Promise<Artist[]>;

  /** Answers what it could read. Only a stopped generation makes it throw. */
  lookupArtists(ids: readonly string[]): Promise<CatalogLookup<Artist>>;

  lookupTracks(ids: readonly string[]): Promise<CatalogLookup<Track>>;
}

export interface CatalogProviderFactoryPort {
  forMarket(market?: string | null): CatalogProviderPort;
}
