import { Link } from 'react-router-dom'
import { Handwritten } from '@/components/brand/handwritten'
import { BrandPageHeader } from '@/components/layout/brand-page-header'
import { Footer } from '@/components/layout/footer'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useLocaleStore } from '@/i18n/use-locale'
import { cn, focusRing, shellGutter } from '@/lib/utils'
import {
  formatLegalDate,
  type LegalDocument,
} from '@/components/legal/legal-document'

const linkClass = cn(
  'rounded-control text-link underline underline-offset-4 transition-colors hover:text-ink',
  focusRing,
)

type LegalDocumentViewProps = Readonly<{
  documents: Record<'en' | 'es' | 'pt', LegalDocument>
  updatedIso: string
  contactEmail: string
  version?: string
}>

export function LegalDocumentView({
  documents,
  updatedIso,
  contactEmail,
  version = '',
}: LegalDocumentViewProps) {
  const locale = useLocaleStore((state) => state.locale)
  const document = documents[locale]
  useDocumentTitle(document.title)
  const withEmail = (text: string) => text.replaceAll('{email}', contactEmail)

  return (
    <div className="flex min-h-svh flex-col">
      <BrandPageHeader>
        <LanguageSwitcher />
      </BrandPageHeader>
      <main tabIndex={-1} className={cn(shellGutter, 'flex-1 pb-16 outline-none')}>
        <article className="mx-auto w-full max-w-prose space-y-10">
          <header className="space-y-2">
            <h1 className="tape type-headline">
              <Handwritten>{document.title}</Handwritten>
            </h1>
            <p className="text-support text-ink-quiet">
              {document.updated
                .replace('{date}', formatLegalDate(updatedIso, locale))
                .replace('{version}', version)}
            </p>
            <p className="pt-2 leading-relaxed text-ink-body">{document.intro}</p>
          </header>
          {document.sections.map((section) => (
            <section key={section.title} className="space-y-3">
              <h2 className="type-panel-title text-ink">
                {section.title}
              </h2>
              {section.body.map((block, index) =>
                typeof block === 'string' ? (
                  <p
                    key={`${section.title}-${index}`}
                    className="leading-relaxed text-ink-body"
                  >
                    {withEmail(block)}
                  </p>
                ) : (
                  <ul
                    key={`${section.title}-${index}`}
                    className="space-y-2 pl-5"
                  >
                    {block.map((item) => (
                      <li
                        key={item}
                        className="list-disc leading-relaxed text-ink-body marker:text-ink-muted"
                      >
                        {withEmail(item)}
                      </li>
                    ))}
                  </ul>
                ),
              )}
            </section>
          ))}
          <nav aria-label={document.title} className="border-t border-divider pt-6">
            <ul className="flex flex-col gap-3">
              {document.resources.map((resource) => (
                <li key={resource.href}>
                  {resource.href.startsWith('/') ? (
                    <Link to={resource.href} className={linkClass}>
                      {resource.label}
                    </Link>
                  ) : (
                    <a
                      href={resource.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {resource.label}
                    </a>
                  )}
                </li>
              ))}
              <li>
                <a href={`mailto:${contactEmail}`} className={linkClass}>
                  {withEmail(document.contactLink)}
                </a>
              </li>
            </ul>
          </nav>
        </article>
      </main>
      <Footer />
    </div>
  )
}
