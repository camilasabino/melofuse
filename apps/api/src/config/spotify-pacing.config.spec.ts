import { validateEnvironment } from './production-environment';
import {
  DEFAULT_SPOTIFY_PACING_MODE,
  parseSpotifyCatalogPacing,
} from './spotify-pacing.config';

describe('parseSpotifyCatalogPacing', () => {
  it.each([undefined, '', '  '])('defaults %p to response-to-start', (raw) => {
    expect(parseSpotifyCatalogPacing(raw)).toBe(DEFAULT_SPOTIFY_PACING_MODE);
    expect(parseSpotifyCatalogPacing(raw)).toBe('response-to-start');
  });

  it.each(['response-to-start', 'start-to-start', ' start-to-start '])(
    'parses %p',
    (raw) => {
      expect(parseSpotifyCatalogPacing(raw)).toBe(raw.trim());
    },
  );

  it.each(['400', 'start', 'response', 'START-TO-START'])(
    'rejects %p',
    (raw) => {
      expect(() => parseSpotifyCatalogPacing(raw)).toThrow(
        'SPOTIFY_CATALOG_PACING',
      );
    },
  );

  it('is rejected by production validation when invalid', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
        SPOTIFY_CATALOG_PACING: 'start',
      }),
    ).toThrow('SPOTIFY_CATALOG_PACING');
  });
});
