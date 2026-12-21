export const SPOTIFY_CATALOG_PACING = 'SPOTIFY_CATALOG_PACING';

export const SPOTIFY_PACING_MODES = [
  'response-to-start',
  'start-to-start',
] as const;

export type SpotifyPacingMode = (typeof SPOTIFY_PACING_MODES)[number];

export const DEFAULT_SPOTIFY_PACING_MODE: SpotifyPacingMode =
  'response-to-start';

export function parseSpotifyCatalogPacing(
  raw: string | undefined,
): SpotifyPacingMode {
  const value = raw?.trim();
  if (!value) {
    return DEFAULT_SPOTIFY_PACING_MODE;
  }
  if (value === 'response-to-start' || value === 'start-to-start') {
    return value;
  }
  throw new Error(
    `${SPOTIFY_CATALOG_PACING} must be "response-to-start" or "start-to-start"`,
  );
}
