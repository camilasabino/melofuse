import { AI_MOODS, MoodGenrePresetSchema } from '@melofuse/contracts';
import { toGenreDto } from '@/domain/genre/genre-catalog';
import { moodGenreIds } from '@/domain/genre/mood-genres';
import { GenreCatalogService } from './genre-catalog.service';

describe('GenreCatalogService mood presets', () => {
  const presets = new GenreCatalogService().listMoodPresets();

  it('offers one preset per shared mood', () => {
    expect(presets.map((preset) => preset.mood)).toEqual([...AI_MOODS]);
  });

  it.each(AI_MOODS)('resolves every curated genre of %s', (mood) => {
    const preset = presets.find((item) => item.mood === mood)!;

    expect(preset.genres.map((genre) => genre.id)).toEqual(moodGenreIds(mood));
    expect(
      MoodGenrePresetSchema.safeParse({
        mood,
        genres: preset.genres.map(toGenreDto),
      }).success,
    ).toBe(true);
  });
});
