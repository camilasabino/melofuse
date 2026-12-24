import type { ComponentProps } from 'react'
import { cn, fieldFocus } from '@/lib/utils'

export type InputProps = ComponentProps<'input'>

export function Input({ className, type = 'text', ...props }: Readonly<InputProps>) {
  return (
    <input
      type={type}
      className={cn(
        'pit flex h-12 w-full min-w-0 rounded-control px-3.5 text-body leading-6 text-ink placeholder:text-ink-secondary',
        fieldFocus,
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
