import { cva } from 'class-variance-authority'

export const panelVariants = cva('border', {
  variants: {
    material: {
      panel: 'rounded-panel bg-panel shadow-panel',
      card: 'rounded-card bg-card',
    },
    tone: {
      default: 'border-divider',
      seed: 'border-seed-line',
      danger: 'border-danger-line',
    },
  },
  defaultVariants: {
    material: 'panel',
    tone: 'default',
  },
})
