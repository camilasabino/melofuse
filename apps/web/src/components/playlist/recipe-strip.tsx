import { useId, type ReactNode } from 'react'
import { Cassette } from '@/components/brand/cassette'
import { useT } from '@/i18n/use-t'
import { PLAYLIST_TRACK_CAP } from '@/lib/utils'

export function RecipeStrip({
  way,
  songs,
  songsDetail,
  budgetId,
  children,
}: Readonly<{
  way: 'mix' | 'discover'
  songs: number
  songsDetail: string | null
  budgetId: string
  children: ReactNode
}>) {
  const t = useT()
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="creation-strip panel-face">
      <h2 id={titleId} className="sr-only">
        {t('recipe.title')}
      </h2>
      <div className="creation-strip-grid">
        <div className="flex items-center gap-4">
          <div aria-hidden className="w-32 shrink-0">
            <Cassette label={way} rightReelShare={Math.min(1, songs / PLAYLIST_TRACK_CAP)}>
              <span className="type-digits text-[length:19cqi] leading-none">
                {songs}
                <span className="text-[0.6em]">/{PLAYLIST_TRACK_CAP}</span>
              </span>
            </Cassette>
          </div>
          <div id={budgetId} className="min-w-0">
            <p>
              <span className="type-digits block text-[2rem] leading-none text-seed-2">
                {t('recipe.budgetValue', { count: songs })}
              </span>{' '}
              <span className="font-medium text-ink">
                {t('recipe.budgetCap', { cap: PLAYLIST_TRACK_CAP })}
              </span>
            </p>
            {songsDetail ? (
              <p className="type-caption break-words text-ink-secondary">{songsDetail}</p>
            ) : null}
          </div>
        </div>
        {children}
      </div>
    </section>
  )
}

export function DockSummary({ songs }: Readonly<{ songs: number }>) {
  const t = useT()

  return (
    <p aria-hidden className="dock-summary text-ink-secondary">
      <span className="type-digits block text-[1.375rem] leading-none text-seed-2">
        {t('recipe.budgetValue', { count: songs })}
      </span>
      {t('recipe.budgetCap', { cap: PLAYLIST_TRACK_CAP })}
    </p>
  )
}
