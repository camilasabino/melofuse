import { drawMelofuseMark } from '@/components/brand/melofuse-mark-canvas'
import { layOutCoverTitle, type CoverTitleFace } from '@/lib/cover-title'
import type { CreationMethodId } from '@/lib/creation-methods'
import { isHandwritable } from '@/lib/handwriting'
import { withoutGeneratedPrefix } from '@/lib/playlist-name'

export type PlaylistCoverInput = Readonly<{
  title: string
  way: CreationMethodId
}>

export const COVER_INKS = {
  sky: '#69bdf8',
  pink: '#ff6fac',
  mint: '#67dfba',
  cream: '#fbeacb',
  print: '#0d1130',
  yellow: '#ffd23e',
  orange: '#ff7435',
} as const

const WAY_INK: Readonly<Record<CreationMethodId, string>> = {
  mix: COVER_INKS.sky,
  discover: COVER_INKS.pink,
  ai: COVER_INKS.mint,
}

const COVER_SIZE = 640
const MAX_COVER_BYTES = 250 * 1024
const JPEG_QUALITIES = [0.92, 0.85, 0.75, 0.65, 0.55, 0.45] as const

const STRIPES = [
  { y: 516, height: 22, ink: COVER_INKS.print },
  { y: 538, height: 38, ink: COVER_INKS.yellow },
  { y: 576, height: 24, ink: COVER_INKS.orange },
] as const
const WINDOW = { x: 84, y: 254, width: 472, height: 236 } as const
const MARK_SCALE = 1.04
const TITLE_BOX = { x: 36, y: 24, width: 568, height: 214 } as const

type TitleFont = CoverTitleFace &
  Readonly<{ weight: number; family: string }>

const HANDWRITING: TitleFont = {
  weight: 400,
  family: '"Covered By Your Grace"',
  largest: 112,
  smallest: 44,
  step: 4,
  lineHeight: 0.94,
}

const PLAIN: TitleFont = {
  weight: 600,
  family: 'Rubik, ui-sans-serif, system-ui, sans-serif',
  largest: 76,
  smallest: 44,
  step: 4,
  lineHeight: 1.08,
}

function cssFont({ weight, family }: TitleFont, size: number): string {
  return `${weight} ${size}px ${family}`
}

async function isLoaded(font: TitleFont, title: string): Promise<boolean> {
  try {
    return (await document.fonts.load(cssFont(font, font.largest), title)).length > 0
  } catch {
    return false
  }
}

async function titleFont(title: string): Promise<TitleFont> {
  if (isHandwritable(title) && (await isLoaded(HANDWRITING, title))) {
    return HANDWRITING
  }
  await isLoaded(PLAIN, title)
  return PLAIN
}

function drawLabel(ctx: CanvasRenderingContext2D, way: CreationMethodId): void {
  ctx.fillStyle = WAY_INK[way]
  ctx.fillRect(0, 0, COVER_SIZE, COVER_SIZE)
  for (const { y, height, ink } of STRIPES) {
    ctx.fillStyle = ink
    ctx.fillRect(0, y, COVER_SIZE, height)
  }

  ctx.fillStyle = COVER_INKS.print
  ctx.beginPath()
  ctx.roundRect(WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.height, WINDOW.height / 2)
  ctx.fill()
  drawMelofuseMark(ctx, {
    cut: 'master',
    centerX: WINDOW.x + WINDOW.width / 2,
    centerY: WINDOW.y + WINDOW.height / 2,
    scale: MARK_SCALE,
    inks: {
      left: COVER_INKS.sky,
      right: COVER_INKS.mint,
      tape: COVER_INKS.pink,
      reels: COVER_INKS.cream,
    },
  })
}

function drawTitle(ctx: CanvasRenderingContext2D, title: string, font: TitleFont): void {
  const { size, lines } = layOutCoverTitle(title, font, TITLE_BOX, (text, px) => {
    ctx.font = cssFont(font, px)
    const ink = ctx.measureText(text)
    return {
      width: ink.width,
      ascent: ink.actualBoundingBoxAscent,
      descent: ink.actualBoundingBoxDescent,
    }
  })

  ctx.fillStyle = COVER_INKS.print
  ctx.font = cssFont(font, size)
  for (const { text, baseline } of lines) {
    ctx.fillText(text, TITLE_BOX.x, TITLE_BOX.y + baseline)
  }
}

function encode(canvas: HTMLCanvasElement): string {
  let base64 = ''
  for (const quality of JPEG_QUALITIES) {
    base64 = canvas
      .toDataURL('image/jpeg', quality)
      .replace(/^data:image\/jpeg;base64,/, '')
    if (Math.ceil((base64.length * 3) / 4) <= MAX_COVER_BYTES) {
      break
    }
  }
  return base64
}

export async function renderPlaylistCoverBase64({
  title,
  way,
}: PlaylistCoverInput): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = COVER_SIZE
  canvas.height = COVER_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas unavailable')
  }

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  const label = withoutGeneratedPrefix(title)
  const font = await titleFont(label)
  drawLabel(ctx, way)
  drawTitle(ctx, label, font)
  return encode(canvas)
}
