import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Smile } from 'lucide-react'
import type { AiMood, MoodGenrePresetDto } from '@melofuse/contracts'
import { MOOD_LABEL_KEYS } from '@/components/ai/ai-copy'
import { useGenreLabel } from '@/components/genres/genre-labels'
import { FilterSelect } from '@/components/playlist/filter-select'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useT } from '@/i18n/use-t'
import { api, type Genre } from '@/lib/api'

function hasSameGenres(
  first: readonly Genre[],
  second: readonly Genre[],
): boolean {
  const ids = new Set(second.map((genre) => genre.id))
  return first.length === ids.size && first.every((genre) => ids.has(genre.id))
}

export function MoodPresetSelect({
  selected,
  isUntouchedPreset,
  onApply,
}: Readonly<{
  selected: readonly Genre[]
  isUntouchedPreset: boolean
  onApply: (genres: readonly Genre[]) => void
}>) {
  const t = useT()
  const genreLabel = useGenreLabel()
  const [pending, setPending] = useState<MoodGenrePresetDto | null>(null)
  const presetsQuery = useQuery({
    queryKey: ['genres', 'moods'],
    queryFn: api.listMoodPresets,
    staleTime: Infinity,
  })
  const presets = presetsQuery.data?.presets ?? []
  const current = presets.find((preset) =>
    hasSameGenres(preset.genres, selected),
  )

  function choose(mood: AiMood | null) {
    const preset = presets.find((item) => item.mood === mood)
    if (!preset || preset === current) {
      return
    }
    if (selected.length === 0 || isUntouchedPreset) {
      onApply(preset.genres)
      return
    }
    setPending(preset)
  }

  function confirmReplacement() {
    if (pending) {
      onApply(pending.genres)
    }
    setPending(null)
  }

  if (presets.length === 0) {
    return null
  }

  return (
    <div className="space-y-2">
      <FilterSelect<AiMood | null>
        label={t('mood.label')}
        hideLabel
        placeholder={t('mood.label')}
        icon={Smile}
        value={current?.mood ?? null}
        isActive={Boolean(current)}
        panelClassName="grid grid-flow-col grid-rows-5"
        onChange={choose}
        options={presets.map(({ mood }) => ({
          id: mood,
          key: mood,
          label: t(MOOD_LABEL_KEYS[mood]),
        }))}
      />
      <ConfirmDialog
        open={pending !== null}
        title={t('mood.replaceTitle')}
        description={
          pending
            ? t('mood.replaceBody', {
                mood: t(MOOD_LABEL_KEYS[pending.mood]),
                genres: pending.genres.map(genreLabel).join(', '),
              })
            : ''
        }
        confirmLabel={t('mood.replaceConfirm')}
        cancelLabel={t('mood.replaceCancel')}
        preferCancelFocus
        onConfirm={confirmReplacement}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}
