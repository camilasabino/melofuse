import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { DocumentPage } from '@/components/layout/document-page'
import { useLocaleStore } from '@/i18n/use-locale'

const sections = [
  { id: 'first', title: 'First section' },
  { id: 'second', title: 'Second section' },
]

function renderPage(contents?: typeof sections) {
  return render(
    <MemoryRouter>
      <DocumentPage title="Terms" intro="Intro" contents={contents}>
        {sections.map(({ id, title }) => (
          <section key={id} id={id}>
            <h2>{title}</h2>
          </section>
        ))}
      </DocumentPage>
    </MemoryRouter>,
  )
}

describe('DocumentPage', () => {
  beforeEach(() => {
    useLocaleStore.getState().setLocale('en')
  })

  afterEach(() => {
    window.location.hash = ''
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })

  it('links every section from the contents', () => {
    renderPage(sections)

    const contents = screen.getByRole('navigation', { name: 'On this page' })
    const links = within(contents).getAllByRole('link', { hidden: true })

    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#first', '#second'])
  })

  it('leaves the contents out when the page has none', () => {
    renderPage()

    expect(screen.queryByRole('navigation', { name: 'On this page' })).not.toBeInTheDocument()
  })

  it('opens on the section named in the address', () => {
    const scrolled: string[] = []
    Element.prototype.scrollIntoView = function scrollIntoView(this: Element) {
      scrolled.push(this.id)
    }
    window.location.hash = '#second'

    renderPage(sections)

    expect(scrolled).toEqual(['second'])
  })
})
