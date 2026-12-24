import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { WayDemo } from '@/components/landing/way-demo'
import { buttonVariants } from '@/components/ui/button'
import { useSeen } from '@/hooks/use-seen'
import type { MessageKey } from '@/i18n/messages'
import { useT } from '@/i18n/use-t'
import { APP_HOME_PATH } from '@/lib/app-routes'
import { CREATION_METHODS, type CreationMethodId } from '@/lib/creation-methods'

const DEMO_COPY: Readonly<Record<CreationMethodId, { title: MessageKey; body: MessageKey }>> = {
  mix: { title: 'landing.mix.title', body: 'landing.mix.body' },
  discover: { title: 'landing.discover.title', body: 'landing.discover.body' },
  ai: { title: 'landing.ai.title', body: 'landing.ai.body' },
}

function targetIndex(key: string, current: number): number | null {
  const last = CREATION_METHODS.length - 1
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return current === last ? 0 : current + 1
    case 'ArrowLeft':
    case 'ArrowUp':
      return current === 0 ? last : current - 1
    case 'Home':
      return 0
    case 'End':
      return last
    default:
      return null
  }
}

export function WaysToStart({ isRestricted }: Readonly<{ isRestricted: boolean }>) {
  const t = useT()
  const baseId = useId()
  const [open, setOpen] = useState<CreationMethodId>(CREATION_METHODS[0].id)
  const tabs = useRef(new Map<CreationMethodId, HTMLButtonElement>())
  const panes = useRef<HTMLDivElement>(null)
  const isSeen = useSeen(panes)
  const titleKey =
    CREATION_METHODS.length === 3 ? 'landing.threeWaysTitle' : 'landing.waysTitle'

  function handleKeyDown(event: KeyboardEvent, index: number) {
    const target = targetIndex(event.key, index)
    if (target === null) {
      return
    }
    event.preventDefault()
    const { id } = CREATION_METHODS[target]
    setOpen(id)
    tabs.current.get(id)?.focus()
  }

  return (
    <section aria-labelledby={`${baseId}-title`} className="landing-ways">
      <h2 id={`${baseId}-title`} className="type-headline text-ink">
        {t(titleKey)}
      </h2>
      <div className="way-picker">
        <div role="tablist" aria-labelledby={`${baseId}-title`} className="way-tabs">
          {CREATION_METHODS.map(({ id, labelKey, descriptionKey }, index) => (
            <button
              key={id}
              ref={(element) => {
                if (element) {
                  tabs.current.set(id, element)
                } else {
                  tabs.current.delete(id)
                }
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${id}`}
              data-way={id}
              aria-selected={open === id}
              aria-controls={`${baseId}-pane-${id}`}
              tabIndex={open === id ? 0 : -1}
              onClick={() => setOpen(id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className="way-tab"
            >
              <span id={`${baseId}-name-${id}`} className="way-tab-name">
                {id === 'ai' ? (
                  <>
                    <span className="max-sm:sr-only">{t(labelKey)}</span>
                    <span aria-hidden className="sm:hidden">
                      {t('nav.aiShort')}
                    </span>
                  </>
                ) : (
                  t(labelKey)
                )}
              </span>
              <span className="way-tab-about">
                {t(descriptionKey)}
              </span>
            </button>
          ))}
        </div>
        <div ref={panes} className="way-panes" data-seen={isSeen || undefined}>
          {CREATION_METHODS.map(({ id, labelKey, to }) => (
            <div
              key={id}
              role="tabpanel"
              id={`${baseId}-pane-${id}`}
              aria-labelledby={`${baseId}-name-${id}`}
              data-way={id}
              data-open={open === id || undefined}
              className="way-pane"
            >
              <div className="way-words">
                <h3 className="way-title">{t(DEMO_COPY[id].title)}</h3>
                <p className="text-lede text-ink-secondary">{t(DEMO_COPY[id].body)}</p>
                <Link
                  to={isRestricted ? APP_HOME_PATH : to}
                  className={buttonVariants({ variant: 'secondary' })}
                >
                  {t('landing.goTo', { name: t(labelKey) })}
                </Link>
              </div>
              <WayDemo way={id} />
            </div>
          ))}
        </div>
      </div>
      <p className="text-caption text-ink-secondary">{t('landing.exampleNote')}</p>
    </section>
  )
}
