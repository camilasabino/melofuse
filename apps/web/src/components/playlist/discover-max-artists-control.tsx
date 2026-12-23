import {
  effectiveMaxArtists,
  maxArtistsValueText,
  selectableArtistRange,
} from '@/components/playlist/discover-max-artists'
import { Dial } from '@/components/ui/dial'
import { useT } from '@/i18n/use-t'

export function DiscoverMaxArtistsControl({
  value,
  songs,
  clampedTo,
  onChange,
}: Readonly<{
  value: number | null
  songs: number
  clampedTo: number | null
  onChange: (value: number) => void
}>) {
  const t = useT()
  const range = selectableArtistRange(songs)
  const shown = effectiveMaxArtists(value, songs)

  return (
    <div>
      <Dial
        id="discoverMaxArtists"
        label={t('discover.maxArtists.label')}
        hint={t('discover.maxArtists.hint')}
        min={range?.min ?? shown}
        max={range?.max ?? shown}
        value={shown}
        valueText={maxArtistsValueText(shown, t)}
        readOnly={!range}
        onChange={onChange}
      />
      <p role="status" className={clampedTo === null ? 'sr-only' : 'type-caption mt-1'}>
        {clampedTo === null ? '' : t('discover.maxArtists.clamped', { count: clampedTo })}
      </p>
    </div>
  )
}
