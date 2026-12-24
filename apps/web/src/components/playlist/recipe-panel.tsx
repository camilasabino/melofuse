import { Fragment, type ReactNode } from 'react'
import { SeedStack, type StackSeed } from '@/components/playlist/seed-stack'
import { cn, focusRing } from '@/lib/utils'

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
    return <p className="text-ink-secondary">{emptyHint}</p>
  }

  // Separate stickers are wider than overlapping discs, so the names drop below them.
  const wraps = wrapNames || seeds.every((seed) => seed.artwork === 'genre')

  return (
    <div className={cn('flex min-w-0 items-center gap-3', wraps && 'flex-wrap')}>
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
            wraps && 'grow basis-40',
          )}
        >
          {namesContent}
        </p>
      ) : (
        <p
          className={cn(
            'min-w-0 line-clamp-2 font-semibold text-ink',
            wraps && 'grow basis-40',
          )}
          title={names}
        >
          {names}
        </p>
      )}
    </div>
  )
}
