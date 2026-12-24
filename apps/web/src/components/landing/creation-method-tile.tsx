import { CreationCassette } from '@/components/creation/creation-cassette'
import { useT } from '@/i18n/use-t'
import type { CreationMethod } from '@/lib/creation-methods'

export function CreationMethodTile({ method }: Readonly<{ method: CreationMethod }>) {
  const t = useT()

  return (
    <li className="min-w-0 space-y-3">
      <h3>
        <CreationCassette id={method.id} className="max-sm:aspect-[1000/380]">
          {t(method.labelKey)}
        </CreationCassette>
      </h3>
      <p className="max-w-[40ch] text-lede text-ink">{t(method.descriptionKey)}</p>
    </li>
  )
}
