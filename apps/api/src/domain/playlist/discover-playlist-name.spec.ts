import { MAX_ARTISTS, MAX_TRACKS } from '@/domain/constants';
import {
  DISCOVER_MIN_SIMILAR,
  buildDiscoverPlaylistDescription,
  buildDiscoverPlaylistName,
  discoverSeedPhrase,
  discoverSimilarTargetForTracks,
  tracksPerSeedForDiscoverTarget,
} from './discover-playlist-name';

describe('discover playlist naming helpers', () => {
  it('builds names and descriptions for artist and track seeds', () => {
    expect(buildDiscoverPlaylistName('  Cher  ')).toContain('Cher');
    expect(buildDiscoverPlaylistName('   ')).toContain('Discover');

    expect(
      buildDiscoverPlaylistDescription({
        seedName: 'Believe',
        seedType: 'track',
        artistName: 'Cher',
      }),
    ).toContain('Believe');

    expect(
      buildDiscoverPlaylistDescription({
        seedName: 'Believe',
        seedType: 'track',
      }),
    ).toContain('Around');

    expect(
      buildDiscoverPlaylistDescription({
        seedName: 'Cher',
        seedType: 'artist',
      }),
    ).toContain('orbit');

    expect(
      buildDiscoverPlaylistDescription({ seedName: '   ', seedType: 'track' }),
    ).toContain('this pick');

    expect(buildDiscoverPlaylistName('a'.repeat(200)).length).toBeLessThan(200);
  });

  it('summarizes several artist seeds', () => {
    expect(buildDiscoverPlaylistName('Sade')).toBe(
      'Melofuse · Discover · Sade',
    );
    expect(buildDiscoverPlaylistName('Sade', 'Maxwell')).toBe(
      'Melofuse · Discover · Sade + Maxwell',
    );
    expect(buildDiscoverPlaylistName('Sade', 'Maxwell', 'Aaliyah')).toBe(
      'Melofuse · Discover · Sade + 2',
    );
    expect(discoverSeedPhrase(['Sade'])).toBe('Sade');
    expect(discoverSeedPhrase(['Sade', 'Maxwell'])).toBe('Sade and Maxwell');
    expect(discoverSeedPhrase([' Sade ', 'Maxwell', 'Aaliyah'])).toBe(
      'Sade, Maxwell and Aaliyah',
    );
    expect(discoverSeedPhrase(['  '])).toBe('');
    expect(
      buildDiscoverPlaylistDescription({
        seedName: discoverSeedPhrase(
          Array.from({ length: 5 }, () => 'a'.repeat(200)),
        ),
      }),
    ).toHaveLength(300);
  });

  it('sizes similar-artist and per-seed targets', () => {
    expect(discoverSimilarTargetForTracks(10)).toBe(10);
    expect(tracksPerSeedForDiscoverTarget(30, 0)).toBe(1);
    expect(tracksPerSeedForDiscoverTarget(30, 5)).toBe(6);
    expect(tracksPerSeedForDiscoverTarget(50, 12)).toBe(5);
    expect(tracksPerSeedForDiscoverTarget(1, 2)).toBe(1);
  });

  it('keeps the previous per-artist share wherever floor(50 / artists) could fill the target', () => {
    for (
      let artists = DISCOVER_MIN_SIMILAR;
      artists <= MAX_ARTISTS;
      artists++
    ) {
      const cap = Math.floor(MAX_TRACKS / artists);
      for (let target = 1; target <= artists * cap; target++) {
        expect(tracksPerSeedForDiscoverTarget(target, artists)).toBe(
          Math.min(cap, Math.max(1, Math.ceil(target / artists))),
        );
      }
    }
  });
});
