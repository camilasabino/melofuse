import { useEffect, useId, useRef, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Disc3, MoreHorizontal, UserRound } from 'lucide-react'
import type { TrackDto } from '@melofuse/contracts'
import type { DiscoverFromResult } from '@/components/playlist/discover-from-result-context'
import { creditedResultArtists } from '@/components/playlist/discover-seed-handoff'
import { popoverSurfaceClass, usePopover } from '@/hooks/use-popover'
import { useT } from '@/i18n/use-t'
import { cn, focusRing, formatCreditedArtists } from '@/lib/utils'

const menuItemClass =
  'flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left type-control text-ink transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'

export function TrackDiscoverMenu({
  track,
  discover,
}: Readonly<{
  track: TrackDto
  discover: DiscoverFromResult
}>) {
  const t = useT()
  const triggerId = useId()
  const menuId = useId()
  const popover = usePopover<HTMLUListElement>({ align: 'end', strategy: 'viewport' })
  const { open, triggerRef, focusItem } = popover
  const initialItem = useRef<'first' | 'last'>('first')
  const restoresFocus = useRef(false)

  useEffect(() => {
    if (open) {
      restoresFocus.current = true
      focusItem(initialItem.current)
      initialItem.current = 'first'
      return
    }
    if (!restoresFocus.current) {
      return
    }
    restoresFocus.current = false
    const frame = window.requestAnimationFrame(() => {
      const active = document.activeElement
      if (active === null || active === document.body) {
        triggerRef.current?.focus({ preventScroll: true })
      }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open, focusItem, triggerRef])

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    event.preventDefault()
    const target = event.key === 'ArrowUp' ? 'last' : 'first'
    if (open) {
      focusItem(target)
      return
    }
    initialItem.current = target
    popover.setOpen(true)
  }

  function onMenuKeyDown(event: KeyboardEvent) {
    if (event.key === 'Tab') {
      popover.close(true)
      return
    }
    popover.onPanelKeyDown(event)
  }

  function choose(select: () => void) {
    restoresFocus.current = false
    popover.close(false)
    select()
  }

  return (
    <div ref={popover.rootRef} className="me-1 shrink-0">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t('discoverFrom.trigger', {
          song: track.name,
          artists: formatCreditedArtists(track),
        })}
        onClick={popover.toggle}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          'inline-flex size-10 items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-hover hover:text-ink',
          open && 'bg-hover text-ink',
          focusRing,
        )}
      >
        <MoreHorizontal aria-hidden className="size-4" />
      </button>
      {open
        ? createPortal(
            <ul
              ref={popover.panelRef}
              id={menuId}
              role="menu"
              tabIndex={-1}
              aria-labelledby={triggerId}
              data-popover-panel
              data-placement={popover.placement}
              style={popover.panelStyle}
              onKeyDown={onMenuKeyDown}
              className={cn(
                popoverSurfaceClass,
                'fixed z-50 w-max min-w-56 max-w-[min(20rem,calc(100vw-1rem))] rounded-card py-1',
              )}
            >
              <li role="none">
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  data-popover-item
                  className={menuItemClass}
                  onClick={() => choose(() => discover.selectTrack(track))}
                >
                  <Disc3 aria-hidden className="size-3.5 shrink-0" />
                  {t('discoverFrom.song')}
                </button>
              </li>
              {creditedResultArtists(track).map((artist) => (
                <li key={artist.id} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    data-popover-item
                    className={menuItemClass}
                    onClick={() => choose(() => discover.selectArtist(artist))}
                  >
                    <UserRound aria-hidden className="size-3.5 shrink-0" />
                    <span className="min-w-0 break-words">
                      {t('discoverFrom.artist', { artist: artist.name })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}
    </div>
  )
}
