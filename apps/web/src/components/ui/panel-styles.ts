import { cva } from 'class-variance-authority'

export const panelVariants = cva('', {
  variants: {
    material: {
      panel: 'panel-face',
      card: 'rounded-card bg-card',
    },
    tone: {
      default: '',
      seed: '',
      danger: 'notice notice-danger',
    },
  },
  compoundVariants: [
    {
      material: 'card',
      tone: ['default', 'seed'],
      className: 'shadow-[0_0_0_1px_var(--color-divider)]',
    },
  ],
  defaultVariants: {
    material: 'panel',
    tone: 'default',
  },
})
