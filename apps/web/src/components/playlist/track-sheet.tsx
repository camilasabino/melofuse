import { useId, type ReactNode } from 'react'
import type { TrackDto } from '@melofuse/contracts'
import { Handwritten } from '@/components/brand/handwritten'
import { TrackListToggle } from '@/components/playlist/track-list-disclosure'
import { occurrenceKeys } from '@/components/playlist/track-curation'
import type { SideId, TrackSide } from '@/components/playlist/track-sides'
import { SegmentedControl } from '@/components/ui/segmented-control'
import {
  TRACK_PREVIEW_LIMIT,
  type TrackSheetState,
} from '@/hooks/use-track-sheet'
import { useT } from '@/i18n/use-t'
import type { MessageKey } from '@/i18n/messages'
import { cn } from '@/lib/utils'

export type TrackSheetRow = Readonly<{
  key: string
  track: TrackDto
  number: number
  className?: string
}>

type RenderRow = (row: TrackSheetRow) => ReactNode

const SIDE_LABEL_KEYS = {
  a: 'preview.sideA',
  b: 'preview.sideB',
} as const satisfies Record<SideId, MessageKey>

export const trackRowClass =
  'flex items-center border-b border-divider transition-colors last:border-b-0'

export function TrackSheet({
  sheet,
  header,
  label,
  renderRow,
}: Readonly<{
  sheet: TrackSheetState
  header?: ReactNode
  label?: string
  renderRow: RenderRow
}>) {
  const listId = useId()
  const { tracks, sides, expanded } = sheet
  const keys = occurrenceKeys(tracks)
  const isCollapsible = tracks.length > TRACK_PREVIEW_LIMIT
  const visible =
    isCollapsible && !expanded ? tracks.slice(0, TRACK_PREVIEW_LIMIT) : tracks

  return (
    <div
      data-sides={sides ? '' : undefined}
      className="stage-list track-sheet @container/sheet"
    >
      {header || sides ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-divider px-3 py-1.5 @min-[44rem]/sheet:gap-x-0 @min-[58rem]/sheet:px-5">
          {sides ? (
            <>
              <SideSelector sheet={sheet} sides={sides} />
              <SideColumnTitles sides={sides} />
            </>
          ) : null}
          {header ? <div className="flex-[1_1_auto]">{header}</div> : null}
        </div>
      ) : null}
      {sides ? (
        <TrackSides sheet={sheet} sides={sides} keys={keys} renderRow={renderRow} />
      ) : (
        <>
          <ol id={listId} aria-label={label}>
            {visible.map((track, index) =>
              renderRow({ key: keys[index], track, number: index + 1 }),
            )}
          </ol>
          {isCollapsible ? (
            <TrackListToggle
              expanded={expanded}
              total={tracks.length}
              controls={listId}
              onToggle={sheet.toggle}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

function SideSelector({
  sheet,
  sides,
}: Readonly<{ sheet: TrackSheetState; sides: readonly TrackSide[] }>) {
  const t = useT()
  return (
    <SegmentedControl
      label={t('preview.sides')}
      layout="fill"
      className="flex-[4_1_9rem] @min-[44rem]/sheet:hidden"
      value={sheet.shownSide}
      onChange={sheet.showSide}
      options={sides.map(({ id }) => ({
        value: id,
        label: <SideName side={id} />,
      }))}
    />
  )
}

// The visible titles over both columns; each list is still named by its own heading.
function SideColumnTitles({ sides }: Readonly<{ sides: readonly TrackSide[] }>) {
  return sides.map(({ id }) => (
    <span
      key={id}
      aria-hidden
      data-side-title={id}
      className={cn(
        'hidden text-seed-2 @min-[44rem]/sheet:block',
        id === 'a'
          ? 'basis-[calc(50%+0.8125rem)] @min-[58rem]/sheet:basis-[calc(50%+1.3125rem)]'
          : 'me-3',
      )}
    >
      <SideName side={id} className="text-[2rem] leading-none" />
    </span>
  ))
}

// Both sides on wide sheets. On narrow ones CSS shows a single side and its first songs,
// so turning the screen never remounts a row.
function TrackSides({
  sheet,
  sides,
  keys,
  renderRow,
}: Readonly<{
  sheet: TrackSheetState
  sides: readonly TrackSide[]
  keys: readonly string[]
  renderRow: RenderRow
}>) {
  const idPrefix = useId()

  return (
      <div className="grid @min-[44rem]/sheet:grid-cols-2">
        {sides.map((side) => {
          const headingId = `${idPrefix}-${side.id}`
          const listId = `${headingId}-songs`

          return (
            <div
              key={side.id}
              data-side={side.id}
              data-shown={side.id === sheet.shownSide || undefined}
              className="min-w-0 not-data-shown:@max-[44rem]/sheet:hidden @min-[58rem]/sheet:px-2 @min-[44rem]/sheet:pb-2 @min-[44rem]/sheet:nth-2:border-l @min-[44rem]/sheet:nth-2:border-dashed @min-[44rem]/sheet:nth-2:border-control/60"
            >
              <h3 id={headingId} className="sr-only">
                <SideName side={side.id} />
              </h3>
              <ol id={listId} start={side.firstNumber} aria-labelledby={headingId}>
                {side.tracks.map((track, index) => {
                  const number = side.firstNumber + index
                  const isExtra = index >= TRACK_PREVIEW_LIMIT && !sheet.expanded
                  return renderRow({
                    key: keys[number - 1],
                    track,
                    number,
                    className: cn(isExtra && '@max-[44rem]/sheet:hidden'),
                  })
                })}
              </ol>
              {side.tracks.length > TRACK_PREVIEW_LIMIT ? (
                <div className="@min-[44rem]/sheet:hidden">
                  <TrackListToggle
                    expanded={sheet.expanded}
                    total={side.tracks.length}
                    controls={listId}
                    onToggle={sheet.toggle}
                  />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
  )
}

function SideName({
  side,
  className = 'text-[1.5625rem] leading-none',
}: Readonly<{ side: SideId; className?: string }>) {
  const t = useT()
  return (
    <span className={cn('whitespace-nowrap', className)}>
      <Handwritten>{t(SIDE_LABEL_KEYS[side])}</Handwritten>
    </span>
  )
}
