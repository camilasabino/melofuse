import type { ComponentProps, ReactNode } from 'react'
import { lettering } from './lettering'

export function Notepad({
  size = 'default',
  writable = false,
  busy = false,
  children,
}: Readonly<{
  size?: 'default' | 'small'
  writable?: boolean
  busy?: boolean
  children: ReactNode
}>) {
  return (
    <div
      className="notepad"
      data-size={size}
      data-writable={writable ? '' : undefined}
      data-busy={busy ? '' : undefined}
    >
      <span aria-hidden className="notepad-binding" />
      {children}
    </div>
  )
}

export function NotepadField({
  value,
  placeholder,
  ...props
}: Readonly<ComponentProps<'textarea'> & { value: string; placeholder: string }>) {
  return (
    <div className="notepad-page">
      <textarea
        className="notepad-text"
        value={value}
        placeholder={placeholder}
        {...lettering(value || placeholder)}
        {...props}
      />
    </div>
  )
}
