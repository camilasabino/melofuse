import { DEFAULT_DISCOVER_ARTISTS } from '@melofuse/contracts'
import {
  DISCOVER_SIZE_SCALE,
  effectiveMaxArtists,
  maxArtistsMarks,
  maxArtistsValueText,
  type MaxArtistsClamp,
  selectableArtistRange,
} from '@/components/playlist/discover-max-artists'
import { Fader } from '@/components/ui/fader'
import { useT } from '@/i18n/use-t'

export function DiscoverMaxArtistsControl({
  value,
  songs,
  clamp,
  onChange,
}: Readonly<{
  value: number | null
  songs: number
  clamp: MaxArtistsClamp | null
  onChange: (value: number) => void
}>) {
  const t = useT()
  const range = selectableArtistRange(songs)
  const shown = effectiveMaxArtists(value, songs)
  const min = range?.min ?? shown
  const max = range?.max ?? shown
  const { marks, crowded } = maxArtistsMarks({ min, max })
  const help =
    max < DEFAULT_DISCOVER_ARTISTS
      ? t('discover.maxArtists.capped', { count: max })
      : t('discover.maxArtists.hint')
  const notice = clamp
    ? t('discover.maxArtists.clamped', { count: clamp.limit })
    : ''

  return (
    <Fader
      id="discoverMaxArtists"
      label={t('discover.maxArtists.label')}
      describedBy="discoverMaxArtists-hint"
      min={min}
      max={max}
      scale={DISCOVER_SIZE_SCALE}
      marks={marks}
      crowdedMarks={crowded}
      value={shown}
      valueText={maxArtistsValueText(shown, t)}
      disabled={!range}
      onChange={onChange}
    >
      {/* The clamp notice takes the place of the help, so nothing below moves. */}
      <div className="fader-help type-caption">
        <p id="discoverMaxArtists-hint" className={clamp ? 'sr-only' : undefined}>
          {help}
        </p>
        <p role="status" className={clamp ? 'text-warning' : 'sr-only'}>
          {notice}
        </p>
      </div>
    </Fader>
  )
}
