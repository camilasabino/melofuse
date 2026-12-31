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
}: Readonly<{
  seeds: readonly StackSeed[]
  stackLabel: string
  names: string
  namesContent?: ReactNode
}>) {
  if (seeds.length === 0) {
    return null
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <SeedStack
        seeds={seeds}
        label={stackLabel}
        size={40}
        max={4}
      />
      {namesContent ? (
        <p className="min-w-0 grow basis-40 break-words font-semibold text-ink">{namesContent}</p>
      ) : (
        <p className="line-clamp-2 min-w-0 grow basis-40 font-semibold text-ink" title={names}>
          {names}
        </p>
      )}
    </div>
  )
}
