import {
  melofuseIsotypeCuts,
  type MelofuseIsotypeCut,
} from '@/components/brand/melofuse-isotype'

export type MelofuseMarkInks = Readonly<{
  left: string
  right: string
  tape: string
  reels: string
}>

export function drawMelofuseMark(
  ctx: CanvasRenderingContext2D,
  { cut, centerX, centerY, scale, inks }: Readonly<{
    cut: MelofuseIsotypeCut
    centerX: number
    centerY: number
    scale: number
    inks: MelofuseMarkInks
  }>,
): void {
  const { leftLoop, rightLoop, crossingTape, reels } = melofuseIsotypeCuts[cut]
  const strands = [
    [leftLoop, inks.left],
    [rightLoop, inks.right],
    [crossingTape, inks.tape],
  ] as const

  ctx.save()
  ctx.translate(centerX, centerY)
  ctx.scale(scale, scale)
  for (const [path, ink] of strands) {
    ctx.fillStyle = ink
    ctx.fill(new Path2D(path))
  }
  ctx.fillStyle = inks.reels
  ctx.fill(new Path2D(reels), 'evenodd')
  ctx.restore()
}
