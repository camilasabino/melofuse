import { Link } from 'react-router-dom'
import { DocumentPage } from '@/components/layout/document-page'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useLocaleStore } from '@/i18n/use-locale'
import { cn, focusRing } from '@/lib/utils'
import {
  formatLegalDate,
  type LegalDocument,
} from '@/components/legal/legal-document'

const linkClass = cn(
  'inline-flex min-h-11 items-center rounded-control text-link underline underline-offset-4 hover:text-ink',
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
  const sections = document.sections.map((section, index) => ({
    ...section,
    id: `section-${index + 1}`,
  }))

  return (
    <DocumentPage
      title={document.title}
      meta={document.updated
        .replace('{date}', formatLegalDate(updatedIso, locale))
        .replace('{version}', version)}
      intro={document.intro}
      contents={sections}
    >
      <article className="document-sheet">
        {sections.map((section) => (
          <section key={section.id} id={section.id} className="document-section">
            <h2 className="type-panel-title text-ink">{section.title}</h2>
            {section.body.map((block, index) =>
              typeof block === 'string' ? (
                <p key={`${section.id}-${index}`}>{withEmail(block)}</p>
              ) : (
                <ul key={`${section.id}-${index}`} className="space-y-2 pl-5">
                  {block.map((item) => (
                    <li key={item} className="list-disc marker:text-ink-secondary">
                      {withEmail(item)}
                    </li>
                  ))}
                </ul>
              ),
            )}
          </section>
        ))}
      </article>
      <nav aria-label={document.title}>
        <ul>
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
    </DocumentPage>
  )
}
