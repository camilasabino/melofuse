import {
  melofuseIsotypeCuts,
  type MelofuseIsotypeCut,
} from '@/components/brand/melofuse-isotype'

export function melofuseMarkWidth(cut: MelofuseIsotypeCut, height: number): number {
  const mark = melofuseIsotypeCuts[cut]
  return (height * mark.width) / mark.height
}

export function drawMelofuseMark(
  ctx: CanvasRenderingContext2D,
  { cut, x, y, height, color }: Readonly<{
    cut: MelofuseIsotypeCut
    x: number
    y: number
    height: number
    color: string
  }>,
): void {
  const mark = melofuseIsotypeCuts[cut]
  const scale = height / mark.height

  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.fillStyle = color
  ctx.fill(new Path2D(mark.path))
  ctx.restore()
}
