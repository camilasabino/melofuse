import type { ReactNode } from 'react'
import { ProviderCredits } from '@/components/brand/provider-credits'
import { ClearAllButton } from '@/components/ui/chip'
import { useT } from '@/i18n/use-t'
import { cn } from '@/lib/utils'

export function SelectionBar({
  count,
  max,
  onClear,
  fromSpotify = false,
  children,
}: Readonly<{
  count: number
  max: number
  onClear: () => void
  fromSpotify?: boolean
  children?: ReactNode
}>) {
  const t = useT()

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1">
      <span className="type-digits text-digits text-ink">
        {count}/{max}
      </span>
      {count > 0 ? (
        <ClearAllButton onClick={onClear}>{t('create.clearAll')}</ClearAllButton>
      ) : null}
      {children ? (
        <div
          className={cn(
            count > 0 &&
              '@max-[34rem]/board:order-last @max-[34rem]/board:-ml-2.5 @max-[34rem]/board:basis-full',
          )}
        >
          {children}
        </div>
      ) : null}
      {fromSpotify && count > 0 ? <ProviderCredits spotify className="ml-auto" /> : null}
    </div>
  )
}
