import { useRef, type ReactNode } from 'react'
import { SavePanelBesideContext, useMeasuredSavePanelBeside } from '@/hooks/use-save-panel-beside'
import { cn } from '@/lib/utils'

type PreviewStageProps = Readonly<{
  identity: ReactNode
  actions?: ReactNode
  notes?: ReactNode
  music?: ReactNode
  recipe?: ReactNode
  after?: ReactNode
  hasPlayer?: boolean
  hasNews?: boolean
  className?: string
}>

// Every slot keeps its index in all states, so React never recreates the player inside `music`.
export function PreviewStage({
  identity,
  actions,
  notes,
  music,
  recipe,
  after,
  hasPlayer = false,
  hasNews = false,
  className,
}: PreviewStageProps) {
  const fuselistRef = useRef<HTMLDivElement>(null)
  const isSavePanelBeside = useMeasuredSavePanelBeside(fuselistRef, hasPlayer)

  return (
    <div className={cn('@container/stage', className)}>
      <div
        ref={fuselistRef}
        className="fuselist"
        data-player={hasPlayer || undefined}
        data-news={hasNews || undefined}
      >
        <div className="fuselist-head">{identity}</div>
        {actions ? (
          <SavePanelBesideContext value={isSavePanelBeside}>
            <aside className="fuselist-keep space-y-4">{actions}</aside>
          </SavePanelBesideContext>
        ) : null}
        {notes ? <div className="fuselist-notes space-y-4">{notes}</div> : null}
        {hasPlayer ? <div aria-hidden className="fuselist-deck panel-face" /> : null}
        <div className="contents">{music}</div>
        {recipe ? <div className="fuselist-recipe">{recipe}</div> : null}
        {after ? <div className="fuselist-after space-y-5">{after}</div> : null}
      </div>
    </div>
  )
}
