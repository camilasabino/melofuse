import type { ReactNode } from 'react'
import { Fragment, useId } from 'react'
import {
  RecipeSummary,
  type RecipeSummaryItem,
} from '@/components/playlist/recipe-summary'
import { SeedStack, type StackSeed } from '@/components/playlist/seed-stack'
import { panelVariants } from '@/components/ui/panel-styles'
import { useT } from '@/i18n/use-t'
import { cn, focusRing, PLAYLIST_TRACK_CAP } from '@/lib/utils'

export type NamedSeedLink = Readonly<{
  id: string
  name: string
  link?: Readonly<{ href: string; label: string }>
}>

export function LinkedSeedNames({
  seeds,
}: Readonly<{ seeds: readonly NamedSeedLink[] }>) {
  return (
    <>
      {seeds.map((seed, index) => (
        <Fragment key={seed.id}>
          {index > 0 ? ', ' : null}
          {seed.link ? (
            <a
              href={seed.link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={seed.link.label}
              className={cn(
                'rounded-sm underline-offset-4 hover:underline',
                focusRing,
              )}
            >
              {seed.name}
            </a>
          ) : (
            seed.name
          )}
        </Fragment>
      ))}
    </>
  )
}

export function RecipeSeeds({
  seeds,
  stackLabel,
  names,
  namesContent,
  emptyHint,
  ringClassName = 'ring-panel',
  wrapNames = false,
}: Readonly<{
  seeds: readonly StackSeed[]
  stackLabel: string
  names: string
  namesContent?: ReactNode
  emptyHint: string
  ringClassName?: string
  wrapNames?: boolean
}>) {
  if (seeds.length === 0) {
    return <p className="text-ink-muted">{emptyHint}</p>
  }

  return (
    <div className={cn('flex min-w-0 items-center gap-3', wrapNames && 'flex-wrap')}>
      <SeedStack
        seeds={seeds}
        label={stackLabel}
        size={40}
        max={4}
        ringClassName={ringClassName}
      />
      {namesContent ? (
        <p
          className={cn(
            'min-w-0 break-words font-semibold text-ink',
            wrapNames && 'grow basis-40',
          )}
        >
          {namesContent}
        </p>
      ) : (
        <p className="min-w-0 line-clamp-2 font-semibold text-ink" title={names}>
          {names}
        </p>
      )}
    </div>
  )
}

export function RecipePanel({
  lead,
  items,
  songs,
  songsDetail,
  budgetId,
  actionFirstWhenStacked = false,
  children,
}: Readonly<{
  lead: ReactNode
  items: readonly RecipeSummaryItem[]
  songs: number
  songsDetail: string | null
  budgetId: string
  actionFirstWhenStacked?: boolean
  children: ReactNode
}>) {
  const t = useT()
  const titleId = useId()

  const summary = (
    <>
      <h2 id={titleId} className="type-heading text-ink">
        {t('recipe.title')}
      </h2>
      {lead}
      <RecipeSummary
        items={items}
        layout="compact"
        className="max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:[&>div]:border-t-0 max-lg:[&>div]:pt-0 max-lg:[&>div:last-child]:col-span-2"
      />
      <div
        id={budgetId}
        className="border-t border-divider pt-4"
      >
        <p className="flex items-baseline gap-2">
          <span className="font-display text-[1.75rem] font-semibold leading-none tabular-nums text-ink">
            {t('recipe.budgetValue', { count: songs })}
          </span>
          <span className="text-ink-secondary tabular-nums">
            {t('recipe.budgetCap', { cap: PLAYLIST_TRACK_CAP })}
          </span>
        </p>
        {songsDetail ? (
          <p className="type-caption mt-1.5 text-ink-muted tabular-nums">
            {songsDetail}
          </p>
        ) : null}
      </div>
    </>
  )

  if (actionFirstWhenStacked) {
    return (
      <div className="flex flex-col gap-5 lg:rounded-panel lg:border lg:border-divider lg:bg-panel lg:p-6 lg:shadow-panel">
        <div className="lg:order-last">{children}</div>
        <section
          aria-labelledby={titleId}
          className="space-y-5 max-lg:rounded-panel max-lg:border max-lg:border-divider max-lg:bg-panel max-lg:p-5 max-lg:shadow-panel max-lg:sm:p-6"
        >
          {summary}
        </section>
      </div>
    )
  }

  return (
    <section
      aria-labelledby={titleId}
      className={panelVariants({ className: 'space-y-5 p-5 sm:p-6' })}
    >
      {summary}
      {children}
    </section>
  )
}
