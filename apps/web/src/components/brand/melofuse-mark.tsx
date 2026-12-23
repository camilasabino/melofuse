import {
  melofuseIsotypeCuts,
  type MelofuseIsotypeCut,
} from '@/components/brand/melofuse-isotype'
import { MELOFUSE_WORDMARK } from '@/components/brand/melofuse-wordmark'
import { cn } from '@/lib/utils'

export type MelofuseTone = 'color' | 'cream' | 'ink'

const PART_CLASSES: Readonly<
  Record<MelofuseTone, readonly [left: string, right: string, tape: string, reels: string]>
> = {
  color: ['fill-way-mix', 'fill-way-ai', 'fill-way-discover', 'fill-paper'],
  cream: ['fill-paper', 'fill-paper', 'fill-paper', 'fill-paper'],
  ink: ['fill-print', 'fill-print', 'fill-print', 'fill-print'],
}

const WORDMARK_CLASS: Readonly<Record<MelofuseTone, string>> = {
  color: 'fill-paper',
  cream: 'fill-paper',
  ink: 'fill-print',
}

const HORIZONTAL_GAP = 30
const HORIZONTAL_WORD_SCALE = { master: 1.06, small: 1.24 } as const
const STACKED_GAP = 22
const STACKED_WORD_SCALE = 0.62

type LogoLayout = Readonly<{
  width: number
  height: number
  mark: string
  word: string
}>

function round(value: number): number {
  return Math.round(value * 100) / 100
}

function horizontalLayout(cut: 'master' | 'small'): LogoLayout {
  const [x, y, width, height] = melofuseIsotypeCuts[cut].box
  const [wordX, , wordWidth] = MELOFUSE_WORDMARK.box
  const scale = HORIZONTAL_WORD_SCALE[cut]
  const wordLeft = width + HORIZONTAL_GAP - wordX * scale
  const baseline = height / 2 + (MELOFUSE_WORDMARK.capHeight * scale) / 2

  return {
    width: round(width + HORIZONTAL_GAP + wordWidth * scale),
    height,
    mark: `translate(${-x} ${-y})`,
    word: `translate(${round(wordLeft)} ${round(baseline)}) scale(${scale})`,
  }
}

function stackedLayout(): LogoLayout {
  const [, y, markWidth, markHeight] = melofuseIsotypeCuts.master.box
  const [wordX, wordY, wordWidth, wordHeight] = MELOFUSE_WORDMARK.box
  const scale = STACKED_WORD_SCALE
  const width = Math.max(wordWidth * scale, markWidth)
  const wordLeft = (width - wordWidth * scale) / 2 - wordX * scale
  const wordTop = markHeight + STACKED_GAP

  return {
    width: round(width),
    height: round(wordTop + wordHeight * scale),
    mark: `translate(${round(width / 2)} ${-y})`,
    word: `translate(${round(wordLeft)} ${round(wordTop - wordY * scale)}) scale(${scale})`,
  }
}

const LOGO_LAYOUTS = {
  horizontal: { cut: 'master', ...horizontalLayout('master') },
  'horizontal-small': { cut: 'small', ...horizontalLayout('small') },
  stacked: { cut: 'master', ...stackedLayout() },
} as const satisfies Record<string, LogoLayout & { cut: MelofuseIsotypeCut }>

export type MelofuseLockup = keyof typeof LOGO_LAYOUTS

function MarkParts({
  cut,
  tone,
}: Readonly<{ cut: MelofuseIsotypeCut; tone: MelofuseTone }>) {
  const { leftLoop, rightLoop, crossingTape, reels } = melofuseIsotypeCuts[cut]
  const [left, right, tape, reel] = PART_CLASSES[tone]

  return (
    <>
      <path d={leftLoop} className={left} />
      <path d={rightLoop} className={right} />
      <path d={crossingTape} className={tape} />
      <path d={reels} className={reel} fillRule="evenodd" />
    </>
  )
}

type AccessibleBrandProps = Readonly<{
  className?: string
  tone?: MelofuseTone
  title?: string
  decorative?: boolean
}>

export function MelofuseMark({
  cut,
  className,
  tone = 'color',
  title = 'Melofuse',
  decorative = false,
}: AccessibleBrandProps & Readonly<{ cut: MelofuseIsotypeCut }>) {
  const { box } = melofuseIsotypeCuts[cut]

  return (
    <svg
      viewBox={box.join(' ')}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
      data-cut={cut}
      style={{ aspectRatio: `${box[2]} / ${box[3]}` }}
      className={cn('brand-art h-10 w-auto shrink-0', className)}
    >
      <MarkParts cut={cut} tone={tone} />
    </svg>
  )
}

export function MelofuseLogo({
  lockup = 'horizontal-small',
  className,
  tone = 'color',
  title = 'Melofuse',
  decorative = false,
}: AccessibleBrandProps & Readonly<{ lockup?: MelofuseLockup }>) {
  const { cut, width, height, mark, word } = LOGO_LAYOUTS[lockup]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      focusable="false"
      data-cut={cut}
      style={{ aspectRatio: `${width} / ${height}` }}
      className={cn('brand-art h-7 w-auto shrink-0', className)}
    >
      <g transform={mark}>
        <MarkParts cut={cut} tone={tone} />
      </g>
      <path
        d={MELOFUSE_WORDMARK.path}
        transform={word}
        className={WORDMARK_CLASS[tone]}
      />
    </svg>
  )
}
