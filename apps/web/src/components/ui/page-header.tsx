import type { Ref } from 'react'
import { Handwritten } from '@/components/brand/handwritten'
import type { CreationMethodId } from '@/lib/creation-methods'

type PageHeaderProps = Readonly<{
  title: string
  description?: string
  way?: CreationMethodId
  headingRef?: Ref<HTMLHeadingElement>
}>

export function PageHeader({
  title,
  description,
  way,
  headingRef,
}: PageHeaderProps) {
  return (
    <header className="space-y-(--title-gap)">
      <h1
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        data-way={way}
        className="tape type-headline outline-none"
      >
        <Handwritten>{title}</Handwritten>
      </h1>
      {description ? (
        <p className="type-lede max-w-[62ch] text-ink-secondary">{description}</p>
      ) : null}
    </header>
  )
}
