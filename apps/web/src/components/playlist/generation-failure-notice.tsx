import type { ReactNode, RefObject } from 'react'
import { CircleAlert } from 'lucide-react'
import { SpotifyLimitExplanation } from '@/components/brand/spotify-limit-explanation'

type GenerationFailureNoticeProps = Readonly<{
  titleId: string
  title: string
  headingRef?: RefObject<HTMLHeadingElement | null>
  explainsSpotifyLimit?: boolean
  actions: ReactNode
  children: ReactNode
}>

export function GenerationFailureNotice({
  titleId,
  title,
  headingRef,
  explainsSpotifyLimit = false,
  actions,
  children,
}: GenerationFailureNoticeProps) {
  return (
    <section
      aria-labelledby={titleId}
      className="notice notice-danger animate-fade-up grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 p-5 ps-6 sm:p-6 sm:ps-7"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-5 text-danger" />
      <div className="min-w-0 space-y-4">
        <div className="space-y-1.5 text-support leading-relaxed text-ink">
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={headingRef ? -1 : undefined}
            className="type-heading outline-none"
          >
            {title}
          </h2>
          {children}
        </div>
        {explainsSpotifyLimit ? <SpotifyLimitExplanation /> : null}
        <div className="flex flex-wrap gap-x-3 gap-y-2 empty:hidden">{actions}</div>
      </div>
    </section>
  )
}
