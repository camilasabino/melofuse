import { cva } from 'class-variance-authority'

export const panelVariants = cva('', {
  variants: {
    material: {
      panel: 'panel-face',
      card: 'rounded-card bg-surface shadow-[0_0_0_1px_var(--color-divider)]',
    },
  },
  defaultVariants: {
    material: 'panel',
  },
})
