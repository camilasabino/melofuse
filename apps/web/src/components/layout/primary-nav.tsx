import { Link, useLocation } from 'react-router-dom'
import { useT } from '@/i18n/use-t'
import {
  destinationCurrent,
  visibleDestinations,
  type AppSection,
} from '@/lib/app-navigation'
import { cn, focusRing } from '@/lib/utils'

type PrimaryNavProps = Readonly<{
  sections: readonly AppSection[]
  className?: string
}>

export function PrimaryNav({ sections, className }: PrimaryNavProps) {
  const t = useT()
  const { pathname } = useLocation()
  const destinations = visibleDestinations(sections)

  if (destinations.length === 0) {
    return null
  }

  return (
    <nav aria-label={t('nav.main')} className={className}>
      <ul className="nav-bed flex gap-1.5 rack:grid rack:gap-1.25">
        {destinations.map(({ to, labelKey, shortLabelKey, way, rackOnly, startsGroup }) => (
          <li
            key={to}
            className={cn(
              'min-w-0 flex-auto',
              rackOnly && 'max-rack:hidden',
              startsGroup && 'rack:mt-4',
            )}
          >
            <Link
              to={to}
              data-way={way}
              aria-current={destinationCurrent(to, pathname)}
              aria-label={shortLabelKey ? t(labelKey) : undefined}
              className={cn('spine', focusRing)}
            >
              {shortLabelKey ? (
                <>
                  <span className="rack:hidden">{t(shortLabelKey)}</span>
                  <span className="max-rack:hidden">{t(labelKey)}</span>
                </>
              ) : (
                t(labelKey)
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
