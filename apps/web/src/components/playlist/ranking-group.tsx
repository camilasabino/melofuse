import { type CSSProperties, type ReactNode, useId, useLayoutEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { seedInk } from '@/components/playlist/song-ink'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/use-t'
import type { RankedSeedUsage } from '@/lib/api'
import {
  barWidthPercent,
  shownInTie,
  TIE_PREVIEW,
  TIE_STEP,
  type TiedGroup,
} from '@/lib/usage-stats'
import { cn, focusRing } from '@/lib/utils'

export type SeedLeading = (
  item: RankedSeedUsage,
  position: number,
  size: 'row' | 'tile',
) => ReactNode

export type RankingGroupProps = Readonly<{
  group: TiedGroup<RankedSeedUsage>
  position: number
  max: number
  isFocusable: boolean
  revealed: number | undefined
  tiedLabel: (count: number) => string
  onReveal: (names: number) => void
  leading: SeedLeading
  displayName: (item: RankedSeedUsage) => ReactNode
}>

function SeedName({
  item,
  className,
  displayName,
}: Readonly<
  Pick<RankingGroupProps, 'displayName'> & { item: RankedSeedUsage; className: string }
>) {
  return (
    <span
      className={cn(
        'min-w-0 line-clamp-2 font-semibold text-ink [overflow-wrap:anywhere]',
        className,
      )}
      title={item.name}
    >
      {displayName(item)}
    </span>
  )
}

function Meter({ useCount, max }: Readonly<{ useCount: number; max: number }>) {
  return (
    <div aria-hidden className="level-meter">
      <span style={{ width: `${barWidthPercent(useCount, max)}%` }} />
    </div>
  )
}

function TieControls({
  size,
  shown,
  rank,
  membersId,
  onReveal,
}: Readonly<{
  size: number
  shown: number
  rank: number
  membersId: string
  onReveal: (names: number) => void
}>) {
  const t = useT()
  const mainRef = useRef<HTMLButtonElement>(null)
  const folded = useRef(false)
  const next = shownInTie(size, shown + TIE_STEP) - shown
  const isWhole = shown === size

  useLayoutEffect(() => {
    if (!folded.current) {
      return
    }
    folded.current = false
    mainRef.current?.focus({ preventScroll: true })
    mainRef.current?.closest('li')?.scrollIntoView?.({ block: 'nearest' })
  }, [shown])

  function fold() {
    folded.current = true
    onReveal(TIE_PREVIEW)
  }

  return (
    <div className="tie-body -ml-2 flex flex-wrap gap-x-2">
      {/* One element for both, so the last batch does not drop the focus. */}
      <Button
        ref={mainRef}
        size="sm"
        variant="ghost"
        className="px-2"
        aria-expanded={isWhole}
        aria-controls={membersId}
        aria-label={
          isWhole
            ? t('stats.tieShowFewerAt', { rank })
            : t('stats.tieShowMoreAt', { count: next, rank })
        }
        onClick={() => (isWhole ? fold() : onReveal(shown + TIE_STEP))}
      >
        <ChevronDown aria-hidden className={cn('size-4', isWhole && 'rotate-180')} />
        {isWhole ? t('stats.tieShowFewer') : t('stats.tieShowMore', { count: next })}
      </Button>
      {!isWhole && shown > TIE_PREVIEW ? (
        <Button
          size="sm"
          variant="ghost"
          className="px-2"
          aria-controls={membersId}
          aria-label={t('stats.tieShowFewerAt', { rank })}
          onClick={fold}
        >
          <ChevronDown aria-hidden className="size-4 rotate-180" />
          {t('stats.tieShowFewer')}
        </Button>
      ) : null}
    </div>
  )
}

export function RankingGroup({
  group,
  position,
  max,
  isFocusable,
  revealed,
  tiedLabel,
  onReveal,
  leading,
  displayName,
}: RankingGroupProps) {
  const t = useT()
  const membersId = useId()
  const { rank, useCount, start, members } = group
  const countLabel =
    useCount === 1 ? t('stats.useCountOne') : t('stats.useCountMany', { count: useCount })
  const isTie = members.length > 1
  const shown = shownInTie(members.length, revealed)

  return (
    <li
      tabIndex={isFocusable ? -1 : undefined}
      data-start={start}
      style={{ '--rank-ink': seedInk(position) } as CSSProperties}
      className={cn(
        'py-2.5 focus-visible:rounded-control max-rack:scroll-below-header-[0px]',
        isTie ? 'tie-group' : 'flex items-center gap-3',
        focusRing,
      )}
    >
      <span className="type-digits min-w-5 shrink-0 text-[1.0625rem] text-(--rank-ink)">
        {rank}
      </span>
      {isTie ? (
        <>
          {/* Indented past the artwork, so every bar shares one track. */}
          <div className="min-w-0 space-y-1.5 pl-14">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="type-caption font-semibold text-ink">
                {tiedLabel(members.length)}
              </span>
              <span className="type-caption shrink-0 tabular-nums text-ink-secondary">
                {countLabel}
              </span>
            </p>
            <Meter useCount={useCount} max={max} />
          </div>
          <ul id={membersId} className="tie-body tie-members">
            {members.slice(0, shown).map((item) => (
              <li key={item.seedKey || item.name} className="flex min-w-0 items-center gap-2">
                {leading(item, position, 'tile')}
                <SeedName item={item} className="type-caption" displayName={displayName} />
              </li>
            ))}
          </ul>
          {shownInTie(members.length) < members.length ? (
            <TieControls
              size={members.length}
              shown={shown}
              rank={rank}
              membersId={membersId}
              onReveal={onReveal}
            />
          ) : null}
        </>
      ) : (
        <>
          {leading(members[0], position, 'row')}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <SeedName item={members[0]} className="type-control" displayName={displayName} />
              <span className="type-caption shrink-0 tabular-nums text-ink-secondary">
                {countLabel}
              </span>
            </div>
            <Meter useCount={useCount} max={max} />
          </div>
        </>
      )}
    </li>
  )
}
