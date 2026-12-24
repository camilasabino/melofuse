import { isHandwritable } from '@/lib/handwriting'
import { cn } from '@/lib/utils'

type HandwrittenProps = Readonly<{
  children: string
  className?: string
}>

export function Handwritten({ children, className }: HandwrittenProps) {
  const byHand = isHandwritable(children)

  return (
    <span
      className={cn(
        byHand ? 'font-hand font-normal' : 'font-sans text-[0.76em] font-semibold leading-[1.2]',
        className,
      )}
    >
      {children}
    </span>
  )
}
