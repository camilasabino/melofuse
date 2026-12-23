import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Handwritten } from '@/components/brand/handwritten'
import { MelofuseLogo } from '@/components/brand/melofuse-mark'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { Spinner } from '@/components/ui/spinner'
import { useDocumentTitle } from '@/hooks/use-document-title'
import type { MessageKey } from '@/i18n/messages'
import { useT } from '@/i18n/use-t'
import type { RecoveryVariant } from '@/lib/runtime-recovery/recovery-variant'
import { cn, focusRing, shellGutter } from '@/lib/utils'

export const RELOAD_STALL_MS = 4000

const COPY: Record<RecoveryVariant, { title: MessageKey; body: MessageKey }> = {
  update: { title: 'recovery.update.title', body: 'recovery.update.body' },
  updateBusy: {
    title: 'recovery.update.title',
    body: 'recovery.updateBusy.body',
  },
  offline: { title: 'recovery.offline.title', body: 'recovery.offline.body' },
  unexpected: {
    title: 'recovery.unexpected.title',
    body: 'recovery.unexpected.body',
  },
  fatal: { title: 'recovery.unexpected.title', body: 'recovery.fatal.body' },
}

type RecoveryScreenProps = Readonly<{
  variant: RecoveryVariant
  reloading?: boolean
  withLanguageSwitcher?: boolean
  children: ReactNode
}>

export function RecoveryScreen({
  variant,
  reloading = false,
  withLanguageSwitcher = false,
  children,
}: RecoveryScreenProps) {
  const t = useT()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [stalled, setStalled] = useState(false)
  const showReloading = reloading && !stalled
  const { title, body } = COPY[variant]
  useDocumentTitle(t(showReloading ? 'recovery.update.reloading' : title))

  useEffect(() => {
    if (!reloading) {
      return
    }
    const timer = window.setTimeout(() => setStalled(true), RELOAD_STALL_MS)
    return () => window.clearTimeout(timer)
  }, [reloading])

  useEffect(() => {
    if (!showReloading) {
      headingRef.current?.focus()
    }
  }, [showReloading])

  return (
    <div className="flex min-h-svh flex-col">
      <header
        className={cn(shellGutter, 'flex items-center justify-between gap-4 py-6')}
      >
        <a
          href="/"
          aria-label="Melofuse"
          className={cn(
            'inline-flex items-center rounded-control hover:brightness-110',
            focusRing,
          )}
        >
          <MelofuseLogo lockup="stacked" decorative className="h-24" />
        </a>
        {withLanguageSwitcher ? <LanguageSwitcher /> : null}
      </header>
      <main className={cn(shellGutter, 'flex flex-1 items-center pb-24')}>
        {showReloading ? (
          <output className="mx-auto flex items-center gap-3 text-ink-body">
            <Spinner size="lg" />
            <span>{t('recovery.update.reloading')}</span>
          </output>
        ) : (
          <section className="mx-auto w-full max-w-prose space-y-6">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="tape type-headline outline-none"
            >
              <Handwritten>{t(title)}</Handwritten>
            </h1>
            <p className="leading-relaxed text-ink-body">{t(body)}</p>
            <div className="flex flex-wrap gap-3 pt-2">{children}</div>
          </section>
        )}
      </main>
    </div>
  )
}
