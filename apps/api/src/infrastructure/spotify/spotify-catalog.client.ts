import { Logger } from '@nestjs/common';
import axios, { type AxiosRequestConfig } from 'axios';
import {
  recordCacheLookup,
  recordCachedSource,
  recordProviderError,
  recordProviderRetry,
  recordResolution,
  type TrackResolutionOutcome,
  startSpotifyCall,
} from '@/application/services/generation-metrics';
import { Artist } from '@/domain/artist/artist.entity';
import { CatalogUnavailableError } from '@/domain/errors/catalog-unavailable.error';
import { InvalidProviderResponseError } from '@/domain/errors/invalid-provider-response.error';
import { SpotifyProviderError } from '@/domain/errors/spotify-provider.error';
import {
  isFatalCatalogError,
  isSpotifyQuotaError,
} from '@/domain/genre/catalog-resolve';
import {
  CATALOG_MATCH_SEARCH_LIMIT,
  type CatalogLookup,
  type CatalogProviderPort,
  type ResolveTrackOptions,
  type SearchTracksOptions,
} from '@/domain/repositories/catalog-provider.port';
import { readExplicit } from '@/domain/track/track-explicit';
import { readTrackPopularity } from '@/domain/track/track-popularity';
import { Track } from '@/domain/track/track.entity';
import { ArtistId } from '@/domain/value-objects/artist-id.vo';
import { TrackId } from '@/domain/value-objects/track-id.vo';
import { RedisCacheService } from '@/infrastructure/cache/redis-cache.service';
import { throwIfGenerationStopped } from '@/application/services/generation-cancellation';
import { matchResolvedTrack, type TrackMissCause } from './pick-resolved-track';
import { SpotifyApiClient } from './spotify-api.client';
import { assertSpotifyResourceId } from './spotify-resource-id';
import { throwIfSpotifyQuotaBlocked } from './spotify-quota-guard';
import { isSpotifyQuotaBlocked } from './spotify-rate-limit';
import {
  isSpotifyArtist,
  isSpotifyTrack,
  readRecordingCredits,
  readSearchPage,
  type SearchPage,
  type SpotifyArtist,
  type SpotifyTrack,
} from './spotify-catalog-payload';
import { readSpotifyRelease } from './spotify-track-release';
import {
  hydrateTrack,
  serializeTrack,
  type CachedTrack,
} from './spotify-track-cache';
import {
  InFlightRequests,
  type ReadOutcome,
  type ReadOutcomes,
} from './in-flight-requests';
import { lookupByIds } from './spotify-catalog-lookup';

export interface CatalogTokenSource {
  getAccessToken(): Promise<string>;
  invalidate(token: string): void;
}

type CachedArtist = {
  id: string;
  name: string;
  imageUrl?: string;
  externalUrl?: string;
};

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const ARTIST_SEARCH_CACHE_TTL_MS = 30 * 60 * 1000;
const ARTIST_CACHE_TTL_MS = 30 * 60 * 1000;
const RESOLVE_CACHE_TTL_MS = 30 * 60 * 1000;
const TRACK_CACHE_TTL_MS = 30 * 60 * 1000;
const SEARCH_TRACKS_CACHE_NAMESPACE = 'search-tracks-v2';
const RESOLVE_TRACK_CACHE_NAMESPACE = 'resolve-track-v6';

type CachedResolution = { track: CachedTrack | null };

export class SpotifyCatalogClient implements CatalogProviderPort {
  private readonly logger = new Logger(SpotifyCatalogClient.name);

  constructor(
    private readonly api: SpotifyApiClient,
    private readonly tokens: CatalogTokenSource,
    private readonly market: string,
    private readonly cache?: RedisCacheService,
    private readonly inFlight = new InFlightRequests(),
  ) {}

  async searchArtists(query: string, limit = 10): Promise<Artist[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 10);
    const key = this.cacheKey('search-artists', query, safeLimit);
    const cached = await this.cache?.getJson<CachedArtist[]>(key);
    recordCacheLookup('spotify', cached, 'searchArtists');
    if (cached) {
      return cached.map(hydrateArtist);
    }

    const data = await startSpotifyCall('searchArtists').run(() =>
      this.request<{
        artists?: { items?: unknown };
      }>('searchArtists', {
        method: 'GET',
        url: '/search',
        params: {
          q: query,
          type: 'artist',
          limit: safeLimit,
          ...this.marketParam(),
        },
      }),
    );

    const page = this.readSearchResults(
      'searchArtists',
      data?.artists?.items,
      isSpotifyArtist,
    );
    const artists = page.readable.map(mapArtist);
    // A discarded item may be a homonym, so a partial page keeps the short TTL.
    const ttlMs =
      page.unreadable.length > 0
        ? SEARCH_CACHE_TTL_MS
        : ARTIST_SEARCH_CACHE_TTL_MS;
    await Promise.all([
      this.cache?.setJson(key, artists.map(serializeArtist), ttlMs),
      ...artists.map((artist) => this.cacheArtist(artist)),
    ]);
    return artists;
  }

  async searchTracks(
    query: string,
    options: SearchTracksOptions = {},
  ): Promise<Track[]> {
    const safeLimit = Math.min(Math.max(options.limit ?? 10, 1), 10);
    const offset = Math.max(options.offset ?? 0, 0);
    const key = this.cacheKey(
      SEARCH_TRACKS_CACHE_NAMESPACE,
      query,
      safeLimit,
      offset,
    );
    const cached = await this.cache?.getJson<CachedTrack[]>(key);
    recordCacheLookup('spotify', cached, 'searchTracks');
    if (cached) {
      recordCachedSource({ tracks: cached.map((track) => track.id) });
      return cached.map(hydrateTrack);
    }

    const call = startSpotifyCall('searchTracks');
    const data = await call.run(() =>
      this.request<{
        tracks?: { items?: unknown };
      }>('searchTracks', {
        method: 'GET',
        url: '/search',
        params: {
          q: query,
          type: 'track',
          limit: safeLimit,
          offset,
          ...this.marketParam(),
        },
      }),
    );

    const tracks = this.readSearchResults(
      'searchTracks',
      data?.tracks?.items,
      isSpotifyTrack,
    ).readable.map((item) => mapTrack(item));
    call.addSource({ tracks: tracks.map((track) => track.id.getValue()) });
    await Promise.all([
      this.cache?.setJson(key, tracks.map(serializeTrack), SEARCH_CACHE_TTL_MS),
      ...tracks.map((track) => this.cacheTrack(track)),
    ]);
    return tracks;
  }

  async resolveTrack(
    artistName: string,
    trackName: string,
    options: ResolveTrackOptions = {},
  ): Promise<Track | null> {
    const artist = artistName.trim();
    const title = trackName.trim();
    if (!artist || !title) {
      return null;
    }
    const expectedArtistId = options.artistId?.trim() || undefined;
    const key = `${this.cacheKey(
      RESOLVE_TRACK_CACHE_NAMESPACE,
      `${artist}\u0000${title}`,
    )}${expectedArtistId ?? ''}`;
    const cached = await this.cache?.getJson<CachedResolution>(key);
    recordCacheLookup('spotify', cached, 'resolveTrack');
    if (cached) {
      recordCachedSource({ tracks: cached.track ? [cached.track.id] : [] });
      return cached.track ? hydrateTrack(cached.track) : null;
    }

    try {
      const call = startSpotifyCall('resolveTrack');
      const data = await call.run(() =>
        this.request<{
          tracks?: { items?: unknown };
        }>('resolveTrack', {
          method: 'GET',
          url: '/search',
          params: {
            q: `track:"${title}" artist:"${artist}"`,
            type: 'track',
            limit: CATALOG_MATCH_SEARCH_LIMIT,
            offset: 0,
            ...this.marketParam(),
          },
        }),
      );

      const page = this.readSearchResults(
        'resolveTrack',
        data?.tracks?.items,
        isSpotifyTrack,
      );

      const scoped = expectedArtistId
        ? page.readable.filter((item) =>
            item.artists.some((a) => a.id === expectedArtistId),
          )
        : page.readable;

      const tracks = scoped.map((item) => {
        const credited =
          (expectedArtistId
            ? item.artists.find((a) => a.id === expectedArtistId)
            : undefined) ?? item.artists[0];
        return mapTrack(item, {
          id: credited.id,
          name: credited.name ?? artist,
        });
      });

      const { track: picked, miss } = matchResolvedTrack(
        tracks,
        artist,
        title,
        {
          requireArtistNameMatch: !expectedArtistId,
          unreadableRecordings: page.unreadable.flatMap(readRecordingCredits),
        },
      );
      recordResolution(
        'track',
        miss
          ? resolveMissCause(miss, {
              readable: page.readable.length,
              unreadable: page.unreadable.length,
              scoped: scoped.length,
            })
          : 'resolved',
      );
      if (picked) {
        call.addSource({ tracks: [picked.id.getValue()] });
      }
      // An unreadable item may have been the match, so a miss proves nothing.
      if (picked || page.unreadable.length === 0) {
        // A scoped match is credited to the expected artist, not the primary one.
        await Promise.all([
          this.cacheResolution(key, picked),
          picked && !expectedArtistId ? this.cacheTrack(picked) : undefined,
        ]);
      } else {
        options.onInconclusiveMiss?.();
      }
      return picked;
    } catch (error) {
      if (isFatalCatalogError(error)) {
        throw error;
      }
      recordResolution('track', 'provider_error');
      this.logger.warn(`resolveTrack failed: ${errorMessage(error)}`);
      options.onInconclusiveMiss?.();
      return null;
    }
  }

  async getArtistsByIds(
    ids: string[],
    options?: { omitAbsent?: boolean },
  ): Promise<Artist[]> {
    for (const id of ids) {
      assertSpotifyResourceId('getArtist', id);
    }

    const { found, failed } = await this.lookupArtists(ids);
    const failure = ids.map((id) => failed.get(id)).find(Boolean);
    if (failure) {
      throw failure;
    }
    // A batch answers null where a single read answers 404.
    if (!options?.omitAbsent && ids.some((id) => !found.has(id))) {
      throw new SpotifyProviderError('SPOTIFY_REQUEST_REJECTED', {
        operation: 'getArtist',
        category: 'rejected',
        status: 404,
      });
    }
    return ids.flatMap((id) => found.get(id) ?? []);
  }

  lookupArtists(ids: readonly string[]): Promise<CatalogLookup<Artist>> {
    return lookupByIds(
      ids,
      {
        operation: 'getArtist',
        namespace: 'artist',
        cached: (id) => this.getCachedArtist(id),
        readOne: (id) => this.fetchArtist(id),
        readMany: (missing) => this.fetchArtists(missing),
      },
      this.inFlight,
    );
  }

  lookupTracks(ids: readonly string[]): Promise<CatalogLookup<Track>> {
    return lookupByIds(
      ids,
      {
        operation: 'getTrack',
        namespace: `track:${this.market}`,
        cached: (id) => this.getCachedTrack(id),
        readOne: (id) => this.fetchTrack(id),
        readMany: (missing) => this.fetchTracks(missing),
      },
      this.inFlight,
    );
  }

  private async fetchArtist(id: string): Promise<Artist> {
    const call = startSpotifyCall('getArtist');
    const data = await call.run(() =>
      this.request<unknown>('getArtist', {
        method: 'GET',
        url: `/artists/${id}`,
      }),
    );
    if (!isSpotifyArtist(data)) {
      throw new InvalidProviderResponseError('getArtist');
    }
    const artist = mapArtist(data);
    call.addSource({ artists: [artist.id.getValue()] });
    await this.cacheArtist(artist, id);
    return artist;
  }

  private async fetchArtists(
    ids: readonly string[],
  ): Promise<ReadOutcomes<Artist>> {
    const call = startSpotifyCall('getArtists', ids.length);
    const data = await call.run(() =>
      this.request<{ artists?: unknown }>('getArtists', {
        method: 'GET',
        url: '/artists',
        params: { ids: ids.join(',') },
      }),
    );

    const artists = this.readSlots(
      'getArtists',
      ids,
      data?.artists,
      isSpotifyArtist,
      mapArtist,
    );
    const read = valuesOf(artists);
    call.addSource({ artists: read.map(([, artist]) => artist.id.getValue()) });
    await Promise.all(read.map(([id, artist]) => this.cacheArtist(artist, id)));
    return artists;
  }

  private async fetchTrack(id: string): Promise<Track> {
    const call = startSpotifyCall('getTrack');
    const data = await call.run(() =>
      this.request<unknown>('getTrack', {
        method: 'GET',
        url: `/tracks/${id}`,
        params: this.marketParam(),
      }),
    );
    if (!isSpotifyTrack(data)) {
      throw new InvalidProviderResponseError('getTrack');
    }
    const track = mapTrack(data);
    call.addSource({ tracks: [track.id.getValue()] });
    await this.cacheTrack(track, id);
    return track;
  }

  private async fetchTracks(
    ids: readonly string[],
  ): Promise<ReadOutcomes<Track>> {
    const call = startSpotifyCall('getTracks', ids.length);
    const data = await call.run(() =>
      this.request<{ tracks?: unknown }>('getTracks', {
        method: 'GET',
        url: '/tracks',
        params: { ids: ids.join(','), ...this.marketParam() },
      }),
    );

    const tracks = this.readSlots(
      'getTracks',
      ids,
      data?.tracks,
      isSpotifyTrack,
      (item) => mapTrack(item),
    );
    const read = valuesOf(tracks);
    call.addSource({ tracks: read.map(([, track]) => track.id.getValue()) });
    await Promise.all(read.map(([id, track]) => this.cacheTrack(track, id)));
    return tracks;
  }

  /** Slots answer in request order: a relinked item comes with another id. */
  private readSlots<I, T>(
    operation: string,
    ids: readonly string[],
    items: unknown,
    isReadable: (item: unknown) => item is I,
    map: (item: I) => T,
  ): ReadOutcomes<T> {
    if (!Array.isArray(items) || items.length !== ids.length) {
      throw new InvalidProviderResponseError(operation);
    }

    const outcomes = new Map<string, ReadOutcome<T>>();
    let unreadable = 0;
    for (const [slot, item] of (items as unknown[]).entries()) {
      if (item === null) {
        continue;
      }
      if (isReadable(item)) {
        outcomes.set(ids[slot], { value: map(item) });
      } else {
        unreadable += 1;
        outcomes.set(ids[slot], {
          error: new InvalidProviderResponseError(operation),
        });
      }
    }
    this.warnUnreadable(operation, unreadable);
    return outcomes;
  }

  private readSearchResults<T>(
    operation: string,
    items: unknown,
    isReadable: (item: unknown) => item is T,
  ): SearchPage<T> {
    const page = readSearchPage(items, isReadable);
    if (!page || (page.readable.length === 0 && page.unreadable.length > 0)) {
      throw new CatalogUnavailableError({
        cause: new InvalidProviderResponseError(operation),
      });
    }

    this.warnUnreadable(operation, page.unreadable.length);
    return page;
  }

  private warnUnreadable(operation: string, count: number): void {
    if (count > 0) {
      this.logger.warn(
        JSON.stringify({ event: 'spotify_items_discarded', operation, count }),
      );
    }
  }

  private cacheKey(
    namespace: string,
    query: string,
    ...parts: number[]
  ): string {
    const normalized = query.trim().toLowerCase();
    return `spotify:${namespace}:${this.market}:${encodeURIComponent(
      normalized,
    )}:${parts.join(':')}`;
  }

  private marketParam(): { market: string } {
    return { market: this.market };
  }

  private async request<T>(
    operation: string,
    config: AxiosRequestConfig,
  ): Promise<T> {
    throwIfGenerationStopped();
    const token = await this.acquireToken();
    try {
      return (await this.api.raw<T>(token, config)).data;
    } catch (error) {
      if (!this.api.isStatus(error, 401)) {
        throw this.toCatalogError(operation, error);
      }
      this.tokens.invalidate(token);
    }

    throwIfGenerationStopped();
    recordProviderRetry('spotify');
    const retryToken = await this.acquireToken();
    try {
      return (await this.api.raw<T>(retryToken, config)).data;
    } catch (error) {
      if (this.api.isStatus(error, 401)) {
        this.tokens.invalidate(retryToken);
        throw new CatalogUnavailableError({
          cause: this.api.toSpotifyError(operation, error),
        });
      }
      throw this.toCatalogError(operation, error);
    }
  }

  private async acquireToken(): Promise<string> {
    if (isSpotifyQuotaBlocked()) {
      recordProviderError('spotify', 'local_cooldown');
      throwIfSpotifyQuotaBlocked();
    }

    try {
      return await this.tokens.getAccessToken();
    } catch (error) {
      if (isSpotifyQuotaError(error)) {
        throw error;
      }
      throw new CatalogUnavailableError({ cause: error });
    }
  }

  private toCatalogError(operation: string, error: unknown): Error {
    const converted = this.api.toSpotifyError(operation, error);
    if (isSpotifyQuotaError(converted) || !isProviderUnavailable(error)) {
      return converted;
    }
    return new CatalogUnavailableError({ cause: converted });
  }

  private getCachedArtist(id: string): Promise<Artist | null> {
    if (!this.cache) {
      return Promise.resolve(null);
    }
    return this.cache
      .getJson<CachedArtist>(`spotify:artist:${id}`)
      .then((artist) => {
        recordCacheLookup('spotify', artist, 'getArtist');
        if (artist) {
          recordCachedSource({ artists: [artist.id] });
        }
        return artist ? hydrateArtist(artist) : null;
      });
  }

  private getCachedTrack(id: string): Promise<Track | null> {
    if (!this.cache) {
      return Promise.resolve(null);
    }
    return this.cache
      .getJson<CachedTrack>(this.trackCacheKey(id))
      .then((track) => {
        recordCacheLookup('spotify', track, 'getTrack');
        if (track) {
          recordCachedSource({ tracks: [track.id] });
        }
        return track ? hydrateTrack(track) : null;
      });
  }

  private trackCacheKey(id: string): string {
    return `spotify:track:${this.market}:${id}`;
  }

  private async cacheResolution(
    key: string,
    track: Track | null,
  ): Promise<void> {
    await this.cache?.setJson(
      key,
      {
        track: track ? serializeTrack(track) : null,
      } satisfies CachedResolution,
      RESOLVE_CACHE_TTL_MS,
    );
  }

  private async cacheArtist(
    artist: Artist,
    requestedId = artist.id.getValue(),
  ): Promise<void> {
    const value = serializeArtist(artist);
    for (const id of new Set([value.id, requestedId])) {
      await this.cache?.setJson(
        `spotify:artist:${id}`,
        value,
        ARTIST_CACHE_TTL_MS,
      );
    }
  }

  private async cacheTrack(
    track: Track,
    requestedId = track.id.getValue(),
  ): Promise<void> {
    const value = serializeTrack(track);
    for (const id of new Set([value.id, requestedId])) {
      await this.cache?.setJson(
        this.trackCacheKey(id),
        value,
        TRACK_CACHE_TTL_MS,
      );
    }
  }
}

function valuesOf<T>(outcomes: ReadOutcomes<T>): [string, T][] {
  return [...outcomes].flatMap(([id, outcome]): [string, T][] =>
    'value' in outcome ? [[id, outcome.value]] : [],
  );
}

function resolveMissCause(
  miss: TrackMissCause,
  page: { readable: number; unreadable: number; scoped: number },
): TrackResolutionOutcome {
  if (page.readable === 0) {
    return page.unreadable > 0 ? 'unreadable_results' : miss;
  }
  return page.scoped === 0 ? 'artist_id_mismatch' : miss;
}

function mapArtist(item: SpotifyArtist): Artist {
  return Artist.create({
    id: ArtistId.create(item.id),
    name: item.name,
    imageUrl: item.images?.[0]?.url,
    externalUrl: item.external_urls?.spotify ?? undefined,
  });
}

function mapTrack(
  item: SpotifyTrack,
  preferredArtist?: { id: string; name: string },
): Track {
  const artist = preferredArtist ?? item.artists[0];
  return Track.create({
    id: TrackId.create(item.id),
    name: item.name,
    artistId: ArtistId.create(artist.id),
    artistName: artist.name,
    durationMs: item.duration_ms,
    popularity: readTrackPopularity(item.popularity),
    uri: item.uri,
    albumName: item.album?.name,
    albumImageUrl: item.album?.images?.[0]?.url,
    artists: item.artists,
    isrc: item.external_ids?.isrc ?? undefined,
    externalUrl: item.external_urls?.spotify ?? undefined,
    explicit: readExplicit(item.explicit),
    ...readSpotifyRelease(item.album),
  });
}

function serializeArtist(artist: Artist): CachedArtist {
  return {
    id: artist.id.getValue(),
    name: artist.name,
    imageUrl: artist.imageUrl,
    externalUrl: artist.externalUrl,
  };
}

function hydrateArtist(artist: CachedArtist): Artist {
  return Artist.create({
    id: ArtistId.create(artist.id),
    name: artist.name,
    imageUrl: artist.imageUrl,
    externalUrl: artist.externalUrl,
  });
}

function isProviderUnavailable(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  const status = error.response?.status;
  return status === undefined || status === 403 || status >= 500;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
