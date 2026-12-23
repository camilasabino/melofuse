import { useId, type ReactNode } from 'react'
import type { Control, FieldValues, Path } from 'react-hook-form'
import { Controller } from 'react-hook-form'
import { ChevronDown, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import type { PopularityMode, TrackOrderMode } from '@melofuse/contracts'
import {
  ORDER_OPTIONS,
  POPULARITY_OPTIONS,
} from '@/components/playlist/generation-options'
import { ActionDock } from '@/components/layout/action-dock'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/feedback'
import { panelVariants } from '@/components/ui/panel-styles'
import { SegmentedControl } from '@/components/ui/segmented-control'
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

export function GenerationSubmitBar({
  formId,
  isGenerating,
  disabledReason,
  error,
  errorId,
  idleLabel,
  busyLabel,
  describedBy,
  docked,
  icon: Icon,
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
  icon: LucideIcon
}>) {
  const reasonId = useId()
  const showReason = Boolean(disabledReason) && !isGenerating
  const describedByIds = [showReason ? reasonId : null, describedBy]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="space-y-3">
      <FieldError id={errorId} role="alert">
        {error}
      </FieldError>
      <ActionDock docked={docked}>
        <Button
          type="submit"
          form={formId}
          size="lg"
          className="w-full"
          loading={isGenerating}
          disabled={Boolean(disabledReason)}
          aria-describedby={describedByIds || undefined}
        >
          {!isGenerating ? <Icon aria-hidden className="size-4" /> : null}
          {isGenerating ? busyLabel : idleLabel}
        </Button>
        {showReason ? (
          <p id={reasonId} className="type-caption text-ink-muted">
            {disabledReason}
          </p>
        ) : null}
      </ActionDock>
    </div>
  )
}

// Side by side while both fit, whatever the rack, the viewport or the zoom leaves.
const workspaceMainClass = 'flex-[999_1_min(100%,34rem)]'

export function GenerationWorkspace({
  aside,
  children,
}: Readonly<{
  aside: ReactNode
  children: ReactNode
}>) {
  return (
    <div
      className={cn(
        'gap-6',
        aside ? 'flex flex-wrap items-start' : 'grid',
      )}
    >
      <div className={cn('min-w-0 space-y-6', aside && workspaceMainClass)}>{children}</div>
      {aside ? (
        <aside className="min-w-0 flex-[1_1_20.5rem]">{aside}</aside>
      ) : null}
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
