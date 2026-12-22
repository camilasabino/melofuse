import { useId } from 'react'
import {
  selectableArtistRange,
  type MaxArtistsNotice,
} from '@/components/playlist/discover-max-artists'
import { Label } from '@/components/ui/label'
import { RangeSlider } from '@/components/ui/range-slider'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/i18n/use-t'

export function DiscoverMaxArtistsNotice({
  notice,
}: Readonly<{ notice: MaxArtistsNotice | null }>) {
  const t = useT()
  let message = ''
  if (notice?.kind === 'clamped') {
    message = t('discover.maxArtists.clamped', { count: notice.count })
  } else if (notice?.kind === 'unavailable') {
    message = t('discover.maxArtists.removed')
  }

  return (
    <p
      role="status"
      className={message ? 'type-caption mt-2 text-ink-secondary' : 'sr-only'}
    >
      {message}
    </p>
  )
}

export function DiscoverMaxArtistsControl({
  value,
  songs,
  onChange,
}: Readonly<{
  value: number | null
  songs: number
  onChange: (value: number | null) => void
}>) {
  const t = useT()
  const id = useId()
  const hintId = `${id}-hint`
  const range = selectableArtistRange(songs)
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4 sm:max-w-xs">
        <div className="min-w-0">
          <Label htmlFor={id}>{t('discover.maxArtists.label')}</Label>
          <p id={hintId} className="mt-1 text-sm text-ink-muted">
            {t(range ? 'discover.maxArtists.hint' : 'discover.maxArtists.unavailable')}
          </p>
        </div>
        <Switch
          id={id}
          checked={range !== null && value !== null}
          disabled={range === null}
          onCheckedChange={(checked) => onChange(checked && range ? range.max : null)}
          aria-describedby={hintId}
        />
      </div>
      {range && value !== null ? (
        <RangeSlider
          id="discoverMaxArtists"
          label={t('library.recipeMaxArtists')}
          min={range.min}
          max={range.max}
          value={value}
          valueText={t('discover.maxArtists.value', { count: value })}
          onChange={onChange}
        />
      ) : null}
    </div>
  )
}
