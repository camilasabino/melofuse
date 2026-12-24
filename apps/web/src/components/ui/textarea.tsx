import type { ComponentProps } from 'react'
import { cn, fieldFocus } from '@/lib/utils'

export type TextareaProps = ComponentProps<'textarea'>

export function Textarea({ className, ...props }: Readonly<TextareaProps>) {
  return (
    <textarea
      className={cn(
        'pit flex min-h-25 w-full resize-y rounded-control px-3.5 py-3 text-body leading-relaxed text-ink placeholder:text-ink-secondary',
        fieldFocus,
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
