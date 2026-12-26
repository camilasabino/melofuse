import { MAX_ARTISTS } from '@melofuse/contracts'
import {
  effectiveMaxArtists,
  maxArtistsValueText,
  selectableArtistRange,
} from '@/components/playlist/discover-max-artists'
import { Stepper } from '@/components/ui/stepper'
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
  const max = range?.max ?? shown
  const help =
    max < MAX_ARTISTS
      ? t('discover.maxArtists.capped', { count: max })
      : t('discover.maxArtists.hint')

  return (
    <Stepper
      id="discoverMaxArtists"
      label={t('discover.maxArtists.label')}
      decreaseLabel={t('discover.maxArtists.decrease')}
      increaseLabel={t('discover.maxArtists.increase')}
      describedBy="discoverMaxArtists-hint"
      min={range?.min ?? shown}
      max={max}
      value={shown}
      valueText={maxArtistsValueText(shown, t)}
      disabled={!range}
      onChange={onChange}
    >
      {/* The clamp notice takes the place of the help, so nothing below moves. */}
      <div className="stepper-help type-caption">
        <p id="discoverMaxArtists-hint" className={clampedTo === null ? undefined : 'sr-only'}>
          {help}
        </p>
        <p role="status" className={clampedTo === null ? 'sr-only' : 'text-warning'}>
          {clampedTo === null ? '' : t('discover.maxArtists.clamped', { count: clampedTo })}
        </p>
      </div>
    </Stepper>
  )
}
