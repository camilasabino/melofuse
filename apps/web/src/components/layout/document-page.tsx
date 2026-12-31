import { useEffect, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Handwritten } from '@/components/brand/handwritten'
import { BrandPageHeader } from '@/components/layout/brand-page-header'
import { Footer } from '@/components/layout/footer'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useT } from '@/i18n/use-t'
import { cn, focusRing, shellGutter } from '@/lib/utils'

const CONTENTS_BESIDE_QUERY = '(min-width: 64rem)'

export type DocumentPageSection = Readonly<{ id: string; title: string }>

type DocumentPageProps = Readonly<{
  title: string
  meta?: string
  intro: string
  contents?: readonly DocumentPageSection[]
  children: ReactNode
}>

export function DocumentPage({
  title,
  meta,
  intro,
  contents,
  children,
}: DocumentPageProps) {
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1))
    target?.scrollIntoView()
  }, [])

  return (
    <div className="flex min-h-svh flex-col">
      <BrandPageHeader>
        <LanguageSwitcher />
      </BrandPageHeader>
      <main
        tabIndex={-1}
        className={cn(shellGutter, 'flex-1 space-y-(--page-gap) pb-16 pt-2 outline-none')}
      >
        <header className="space-y-(--title-gap)">
          <h1 className="tape type-headline">
            <Handwritten>{title}</Handwritten>
          </h1>
          {meta ? <p className="text-support text-ink-secondary">{meta}</p> : null}
          <p className="type-lede max-w-[62ch] text-ink-body">{intro}</p>
        </header>
        {contents ? (
          <div className="grid items-start gap-6 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-10">
            <DocumentContents sections={contents} />
            <div className="min-w-0 max-w-3xl space-y-(--page-gap)">{children}</div>
          </div>
        ) : (
          children
        )}
      </main>
      <Footer />
    </div>
  )
}

function DocumentContents({
  sections,
}: Readonly<{ sections: readonly DocumentPageSection[] }>) {
  const t = useT()
  const beside = useMediaQuery(CONTENTS_BESIDE_QUERY)
  const label = t('legal.contents')
  const links = (
    <ul>
      {sections.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            className={cn(
              'flex min-h-11 items-center rounded-control py-1.5 type-control text-ink-secondary underline-offset-4 hover:text-ink hover:underline lg:min-h-9',
              focusRing,
            )}
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  )

  if (beside) {
    return (
      <nav aria-label={label} className="sticky top-6">
        <p className="pb-2 type-heading text-ink">{label}</p>
        {links}
      </nav>
    )
  }

  return (
    <nav aria-label={label}>
      <details className="document-sheet group">
        <summary
          className={cn(
            'flex min-h-12 list-none items-center justify-between gap-3 rounded-card px-4 type-label text-ink [&::-webkit-details-marker]:hidden',
            focusRing,
          )}
        >
          {label}
          <ChevronDown
            aria-hidden
            className="size-4 text-ink-secondary group-open:rotate-180"
          />
        </summary>
        <div className="px-4 pb-3">{links}</div>
      </details>
    </nav>
  )
}
