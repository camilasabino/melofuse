import { Link } from 'react-router-dom'
import { CreationCassette } from '@/components/creation/creation-cassette'
import { useT } from '@/i18n/use-t'
import type { CreationMethod } from '@/lib/creation-methods'
import { cn, focusRing } from '@/lib/utils'

type CreationMethodCardProps = Readonly<{
  method: CreationMethod
  interactive: boolean
}>

export function CreationMethodCard({ method, interactive }: CreationMethodCardProps) {
  const t = useT()

  const content = (
    <>
      <CreationCassette id={method.id}>{t(method.labelKey)}</CreationCassette>
      <span className="block text-lede text-ink">{t(method.descriptionKey)}</span>
    </>
  )

  if (!interactive) {
    return <div className="space-y-2.5 opacity-50 sm:space-y-3">{content}</div>
  }

  return (
    <Link
      to={method.to}
      className={cn('group block space-y-2.5 rounded-panel sm:space-y-3', focusRing)}
    >
      {content}
    </Link>
  )
}
