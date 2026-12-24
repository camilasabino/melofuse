import { useT } from '@/i18n/use-t'

export function RouteLoading() {
  const t = useT()
  return (
    <output className="page-loading" aria-label={t('common.loading')}>
      <span className="h-13 w-64 max-w-full" />
      <span className="h-4 w-96 max-w-full" />
      <span className="mt-4 h-56" />
    </output>
  )
}
