import { Link } from 'react-router-dom'
import { CreationCassette } from '@/components/creation/creation-cassette'
import { useT } from '@/i18n/use-t'
import type { CreationMethod } from '@/lib/creation-methods'
import { cn, focusRing } from '@/lib/utils'

type CreationMethodCardProps = Readonly<{
  method: CreationMethod
  interactive: boolean
}>

const cardClass = 'grid items-center gap-3 max-sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'

export function CreationMethodCard({ method, interactive }: CreationMethodCardProps) {
  const t = useT()

  const content = (
    <>
      <CreationCassette id={method.id}>{t(method.labelKey)}</CreationCassette>
      <span className="text-body text-ink sm:text-lede">{t(method.descriptionKey)}</span>
    </>
  )

  if (!interactive) {
    return <div className={cn(cardClass, 'opacity-50')}>{content}</div>
  }

  return (
    <Link
      to={method.to}
      className={cn(cardClass, 'group rounded-panel', focusRing)}
    >
      {content}
    </Link>
  )
}
