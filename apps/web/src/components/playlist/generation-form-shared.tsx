import { useId, type ReactNode } from 'react'
import type { Control, FieldValues, Path } from 'react-hook-form'
import { Controller } from 'react-hook-form'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import type { PopularityMode, TrackOrderMode } from '@melofuse/contracts'
import {
  ORDER_OPTIONS,
  POPULARITY_OPTIONS,
} from '@/components/playlist/generation-options'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/feedback'
import { panelVariants } from '@/components/ui/panel-styles'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useOnScreenKeyboard } from '@/hooks/use-on-screen-keyboard'
import { useT } from '@/i18n/use-t'
import { cn, focusRing } from '@/lib/utils'

export const GENERATION_ORDER_MODES = [
  'artist',
  'title',
  'random',
] as const satisfies readonly TrackOrderMode[]

type PopularityFields = FieldValues & { popularity: PopularityMode }
type OrderFields = FieldValues & { orderMode: TrackOrderMode }

export function FamiliarityControl<T extends PopularityFields>({
  control,
}: Readonly<{
  control: Control<T>
}>) {
  const t = useT()
  return (
    <Controller
      control={control}
      name={'popularity' as Path<T>}
      render={({ field }) => {
        const value = field.value as PopularityMode
        const selected = POPULARITY_OPTIONS.find(
          (option) => option.value === value,
        )
        return (
          <div className="min-w-0">
            <SegmentedControl
              layout="fill"
              labelVisible
              label={t('create.reach')}
              value={value}
              onChange={field.onChange}
              options={POPULARITY_OPTIONS.map((option) => ({
                value: option.value,
                label: t(option.labelKey),
              }))}
            />
            {selected ? (
              <p className="type-caption mt-2 text-ink-muted">
                {t(selected.hintKey)}
              </p>
            ) : null}
          </div>
        )
      }}
    />
  )
}

export function OrderControl<T extends OrderFields>({
  control,
}: Readonly<{
  control: Control<T>
}>) {
  const t = useT()
  return (
    <Controller
      control={control}
      name={'orderMode' as Path<T>}
      render={({ field }) => {
        const value = field.value as TrackOrderMode
        const selected = ORDER_OPTIONS.find((option) => option.value === value)
        return (
          <div className="min-w-0">
            <SegmentedControl
              layout="fill"
              labelVisible
              label={t('create.order')}
              value={value}
              onChange={field.onChange}
              options={ORDER_OPTIONS.map((option) => ({
                value: option.value,
                label: t(option.labelKey),
              }))}
            />
            {selected ? (
              <p className="type-caption mt-2 text-ink-muted">
                {t(selected.hintKey)}
              </p>
            ) : null}
          </div>
        )
      }}
    />
  )
}

export function CoverErrorNotice({ message }: Readonly<{ message: string | null }>) {
  if (!message) {
    return null
  }
  return <FieldError>{message}</FieldError>
}

// Wherever the strip falls below the board, on screens tall enough to spare the room.
const FORM_DOCK_QUERY = '(max-width: 74.5rem) and (min-height: 31.3125rem)'

export function GenerationSubmitBar({
  formId,
  isGenerating,
  disabledReason,
  error,
  errorId,
  idleLabel,
  busyLabel,
  describedBy,
  docked = false,
  dockSummary,
}: Readonly<{
  formId?: string
  isGenerating: boolean
  disabledReason: string | null
  error: string | null
  errorId?: string
  idleLabel: string
  busyLabel: string
  describedBy?: string
  docked?: boolean
  dockSummary?: ReactNode
}>) {
  const reasonId = useId()
  const hasDockRoom = useMediaQuery(FORM_DOCK_QUERY)
  const keyboardOpen = useOnScreenKeyboard()
  const isDocked = docked && hasDockRoom && !keyboardOpen
  const showReason = Boolean(disabledReason) && !isGenerating
  const describedByIds = [showReason ? reasonId : null, describedBy]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={cn('is-wide', isDocked && !error ? 'contents' : 'space-y-3')}>
      <FieldError id={errorId} role="alert">
        {error}
      </FieldError>
      <div
        data-action-dock={isDocked ? 'compact' : undefined}
        className={isDocked ? 'form-dock' : 'space-y-2'}
      >
        <Button
          type="submit"
          form={formId}
          size={isDocked ? 'default' : 'lg'}
          className="w-full"
          loading={isGenerating}
          disabled={Boolean(disabledReason)}
          aria-describedby={describedByIds || undefined}
        >
          {!isGenerating ? <span aria-hidden className="record-mark" /> : null}
          {isGenerating ? busyLabel : idleLabel}
        </Button>
        {showReason ? (
          <p id={reasonId} className={cn('text-ink-secondary', !isDocked && 'type-caption')}>
            {disabledReason}
          </p>
        ) : null}
        {isDocked && !showReason ? dockSummary : null}
      </div>
    </div>
  )
}

export function GenerationWorkspace({
  strip,
  children,
}: Readonly<{
  strip: ReactNode
  children: ReactNode
}>) {
  return (
    <div className="creation-desk">
      <div className="creation-board panel-face">
        <div className="creation-board-grid">{children}</div>
      </div>
      {strip}
    </div>
  )
}

export function GenerationSettingsCollapse({
  active,
  collapsed,
  onToggle,
  summary,
  note,
  children,
}: Readonly<{
  active: boolean
  collapsed: boolean
  onToggle: () => void
  summary: string[]
  note?: string | null
  children: ReactNode
}>) {
  const t = useT()
  const regionId = useId()

  return (
    <div className="space-y-6">
      {active ? (
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={regionId}
          onClick={onToggle}
          className={cn(
            'flex w-full items-center gap-3 panel-face px-4 py-3 text-left hover:brightness-110',
            focusRing,
          )}
        >
          <SlidersHorizontal aria-hidden className="size-4 shrink-0 text-accent-fg" />
          <span className="min-w-0 flex-1">
            <span className="block type-heading text-ink">
              {t('create.settings')}
            </span>
            {summary.length > 0 ? (
              <span className="type-caption mt-0.5 block text-ink-secondary">
                {summary.join(' · ')}
              </span>
            ) : null}
          </span>
          <span className="shrink-0 type-caption font-semibold text-link max-sm:sr-only">
            {collapsed ? t('create.showSettings') : t('create.hideSettings')}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              'size-4 shrink-0 text-ink-secondary transition-transform motion-reduce:transition-none',
              !collapsed && 'rotate-180',
            )}
          />
        </button>
      ) : null}
      <div
        id={regionId}
        hidden={collapsed}
        className={cn(active && !collapsed && 'animate-fade-in space-y-6')}
      >
        {active && note ? (
          <p
            className={panelVariants({
              material: 'card',
              className: 'px-4 py-3 text-support text-ink-secondary',
            })}
          >
            {note}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  )
}
