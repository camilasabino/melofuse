import { Link } from 'react-router-dom'
import { useT } from '@/i18n/use-t'
import { SPOTIFY_ACCESS_PATH } from '@/lib/app-routes'
import { cn, focusRing } from '@/lib/utils'

export function SpotifyAccessLink() {
  const t = useT()
  return (
    <Link
      to={SPOTIFY_ACCESS_PATH}
      className={cn(
        'whitespace-nowrap rounded-control font-medium text-link underline decoration-link/60 underline-offset-4 hover:text-ink',
        focusRing,
      )}
    >
      {t('landing.accessMore')}
    </Link>
  )
}
