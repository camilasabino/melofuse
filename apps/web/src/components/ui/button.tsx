import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

const quietClass =
  'rounded-control text-[0.9375rem] font-medium leading-tight transition-colors duration-150 disabled:opacity-50'

export const buttonVariants = cva(
  'inline-flex max-w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        default: 'key',
        secondary: 'key key-blue',
        danger: 'key key-danger',
        outline: cn(
          quietClass,
          'text-ink shadow-[inset_0_0_0_1px_var(--color-control)] hover:bg-hover',
        ),
        ghost: cn(quietClass, 'text-ink hover:bg-hover'),
      },
      size: {
        default: 'min-h-11.5 px-4.5 py-2 text-[1rem]',
        sm: 'min-h-11 px-3.5 py-1.5 text-[0.9375rem]',
        lg: 'min-h-15.5 px-6.5 py-2.5 text-[1.1875rem] [--key-drop:7px]',
        icon: 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean
  }

export function Button({
  className,
  variant,
  size,
  type = 'button',
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading ? <Spinner size="sm" className="text-current" /> : null}
      {children}
    </button>
  )
}
