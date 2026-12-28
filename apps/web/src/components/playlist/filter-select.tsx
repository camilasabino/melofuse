import { useEffect, useId, type KeyboardEvent } from 'react'
import { Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { popoverSurfaceClass, usePopover } from '@/hooks/use-popover'
import { cn, focusRing } from '@/lib/utils'

export type FilterSelectOption<T> = Readonly<{
  id: T
  key: string
  label: string
}>

type FilterSelectProps<T> = Readonly<{
  label: string
  hint?: string
  icon: LucideIcon
  value: T
  options: ReadonlyArray<FilterSelectOption<T>>
  isActive: boolean
  hideLabel?: boolean
  placeholder?: string
  panelClassName?: string
  onChange: (value: T) => void
}>

export function FilterSelect<T>({
  label,
  hint,
  icon: Icon,
  value,
  options,
  isActive,
  hideLabel,
  placeholder,
  panelClassName,
  onChange,
}: FilterSelectProps<T>) {
  const baseId = useId()
  const triggerId = `${baseId}-trigger`
  const listboxId = `${baseId}-listbox`
  const hintId = `${baseId}-hint`
  const popover = usePopover<HTMLDivElement>({ align: 'start' })
  const { open, focusItem } = popover

  useEffect(() => {
    if (open) {
      focusItem('selected')
    }
  }, [open, focusItem])

  const selected = options.find((option) => option.id === value)

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    event.preventDefault()
    if (open) {
      focusItem(event.key === 'ArrowUp' ? 'last' : 'first')
    } else {
      popover.setOpen(true)
    }
  }

  function select(next: T) {
    onChange(next)
    popover.close(true)
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={triggerId} className={cn(hideLabel && 'sr-only')}>
        {label}
      </Label>
      <div ref={popover.rootRef} className="relative w-full sm:max-w-xs">
        <button
          ref={popover.triggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-describedby={hint ? hintId : undefined}
          onClick={popover.toggle}
          onKeyDown={onTriggerKeyDown}
          className={cn(
            'flex h-11 w-full items-center gap-2 rounded-control border border-control bg-pit px-3 text-left text-support transition-colors duration-200 hover:border-control-hover',
            isActive ? 'border-accent-line text-ink' : 'text-ink-secondary',
            focusRing,
          )}
        >
          <Icon aria-hidden className="size-4 shrink-0 text-ink-secondary" />
          <span className="flex-1 truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown
            aria-hidden
            className={cn(
              'size-4 shrink-0 text-ink-secondary transition-transform motion-reduce:transition-none',
              open && 'rotate-180',
            )}
          />
        </button>

        {open ? (
          <div
            ref={popover.panelRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={triggerId}
            data-popover-panel
            data-placement={popover.placement}
            style={popover.panelStyle}
            onKeyDown={popover.onPanelKeyDown}
            className={cn(
              popoverSurfaceClass,
              'w-max min-w-full py-1',
              panelClassName,
            )}
          >
            {options.map((option) => {
              const isSelected = option === selected
              return (
                <button
                  key={option.key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={-1}
                  data-popover-item
                  onClick={() => select(option.id)}
                  className="popover-item"
                >
                  <span className={cn('min-w-0', isSelected && 'font-semibold')}>
                    {option.label}
                  </span>
                  <Check
                    aria-hidden
                    className={cn('popover-check size-4 shrink-0', !isSelected && 'invisible')}
                  />
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="type-caption text-ink-secondary">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
