import { Link, useLocation } from 'react-router-dom'
import { segmentGroupClass, segmentOptionClass } from '@/components/ui/segment-styles'
import { useT } from '@/i18n/use-t'
import { LIBRARY_LINKS } from '@/lib/app-navigation'
import { cn, focusRing } from '@/lib/utils'

export function LibrarySectionNav() {
  const t = useT()
  const { pathname } = useLocation()
  const path = pathname.replace(/\/+$/, '')

  return (
    <nav aria-label={t('nav.libraryMenu')} className="mb-6 rack:hidden">
      <ul
        className={cn(
          segmentGroupClass,
          'm-0 grid list-none grid-cols-2 gap-0.5 sm:max-w-sm',
        )}
      >
        {LIBRARY_LINKS.map(({ to, labelKey }) => {
          const active = path === to
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                className={cn(segmentOptionClass(active), focusRing)}
              >
                {t(labelKey)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
