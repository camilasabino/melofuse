import {
  melofuseIsotypeCuts,
  type MelofuseIsotypeCut,
} from '@/components/brand/melofuse-isotype'

export function melofuseMarkWidth(cut: MelofuseIsotypeCut, height: number): number {
  const [, , width, boxHeight] = melofuseIsotypeCuts[cut].box
  return (height * width) / boxHeight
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
  const { box, leftLoop, rightLoop, crossingTape, reels } = melofuseIsotypeCuts[cut]
  const [boxX, boxY, , boxHeight] = box
  const scale = height / boxHeight

  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(-boxX, -boxY)
  ctx.fillStyle = color
  for (const part of [leftLoop, rightLoop, crossingTape]) {
    ctx.fill(new Path2D(part))
  }
  ctx.fill(new Path2D(reels), 'evenodd')
  ctx.restore()
}
