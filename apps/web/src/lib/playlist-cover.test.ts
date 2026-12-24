import { melofuseIsotypeCuts } from '@/components/brand/melofuse-isotype'
import type { CreationMethodId } from '@/lib/creation-methods'
import { COVER_INKS, renderPlaylistCoverBase64 } from './playlist-cover'

type Paint = Readonly<{ operation: string; ink: string; detail: unknown }>

class RecordingPath2D {
  readonly d: string

  constructor(d: string) {
    this.d = d
  }
}

function recordingContext(paints: Paint[], operations: string[]) {
  const state = { fillStyle: '', font: '' }
  const record = (operation: string, detail: unknown) => {
    paints.push({ operation, ink: state.fillStyle, detail })
  }
  return new Proxy(state, {
    get(_target, property) {
      if (property === 'measureText') {
        return (text: string) => ({
          width: text.length * 20,
          actualBoundingBoxAscent: 40,
          actualBoundingBoxDescent: 10,
        })
      }
      return (...args: unknown[]) => {
        operations.push(String(property))
        if (property === 'fillRect') {
          record('fillRect', args)
        }
        if (property === 'fill') {
          record('fill', (args[0] as RecordingPath2D | undefined)?.d ?? null)
        }
        if (property === 'fillText') {
          record('fillText', { text: args[0], font: state.font })
        }
      }
    },
    set(_target, property, value) {
      if (property === 'fillStyle' || property === 'font') {
        state[property] = value
      }
      return true
    },
  }) as unknown as CanvasRenderingContext2D
}

function stubCanvas(encodings: readonly string[] = ['AAAA']) {
  const paints: Paint[] = []
  const operations: string[] = []
  const canvas = document.createElement('canvas')
  vi.spyOn(canvas, 'getContext').mockReturnValue(
    recordingContext(paints, operations) as unknown as ReturnType<typeof canvas.getContext>,
  )
  const encode = vi.spyOn(canvas, 'toDataURL')
  encodings.forEach((encoding) => {
    encode.mockReturnValueOnce(`data:image/jpeg;base64,${encoding}`)
  })
  const createElement = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation(
    (tag: string, options?: ElementCreationOptions) =>
      tag === 'canvas' ? canvas : createElement(tag, options),
  )
  return { paints, operations, encode }
}

function stubFonts(load: () => Promise<unknown[]>) {
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load } })
}

const texts = (paints: readonly Paint[]) =>
  paints.filter(({ operation }) => operation === 'fillText')

describe('renderPlaylistCoverBase64', () => {
  beforeEach(() => {
    vi.stubGlobal('Path2D', RecordingPath2D)
    stubFonts(() => Promise.resolve([{}]))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(document, 'fonts')
  })

  it('draws a Melofuse-owned cover without loading or drawing any image', async () => {
    const { operations } = stubCanvas()
    const imageConstructor = vi.fn()
    vi.stubGlobal('Image', imageConstructor)

    const cover = await renderPlaylistCoverBase64({
      title: 'Melofuse · Discover · Sade',
      way: 'discover',
    })

    expect(cover).toBe('AAAA')
    expect(operations.length).toBeGreaterThan(0)
    expect(operations).not.toContain('drawImage')
    expect(imageConstructor).not.toHaveBeenCalled()
  })

  it('accepts no Spotify image input', () => {
    type Input = Parameters<typeof renderPlaylistCoverBase64>[0]
    const keys: Array<keyof Input> = ['title', 'way']
    expect(keys).toEqual(['title', 'way'])
    // @ts-expect-error Spotify artwork must not be passed to the cover renderer.
    const invalid: Input = { title: 'Mix', imageUrls: ['https://i.scdn.co/image/a'] }
    expect(invalid.title).toBe('Mix')
  })

  it.each<[CreationMethodId, string]>([
    ['mix', COVER_INKS.sky],
    ['discover', COVER_INKS.pink],
    ['ai', COVER_INKS.mint],
  ])('fills the whole label of a %s cover with its own color', async (way, ink) => {
    const { paints } = stubCanvas()

    await renderPlaylistCoverBase64({ title: 'Night drive', way })

    expect(paints[0]).toEqual({ operation: 'fillRect', ink, detail: [0, 0, 640, 640] })
  })

  it('shows the Twin Reels in full color whatever the way', async () => {
    const { leftLoop, rightLoop, crossingTape, reels } = melofuseIsotypeCuts.master

    for (const way of ['mix', 'discover', 'ai'] as const) {
      const { paints } = stubCanvas()
      await renderPlaylistCoverBase64({ title: 'Night drive', way })

      expect(paints.filter(({ operation, detail }) => operation === 'fill' && detail)).toEqual([
        { operation: 'fill', ink: COVER_INKS.sky, detail: leftLoop },
        { operation: 'fill', ink: COVER_INKS.mint, detail: rightLoop },
        { operation: 'fill', ink: COVER_INKS.pink, detail: crossingTape },
        { operation: 'fill', ink: COVER_INKS.cream, detail: reels },
      ])
      vi.restoreAllMocks()
    }
  })

  it('writes the title by hand, without the generated prefix', async () => {
    const { paints } = stubCanvas()

    await renderPlaylistCoverBase64({ title: 'Melofuse · Mix · Sade', way: 'mix' })

    expect(texts(paints)).toEqual([
      expect.objectContaining({
        ink: COVER_INKS.print,
        detail: { text: 'Sade', font: expect.stringContaining('Covered By Your Grace') },
      }),
    ])
  })

  it('sets the whole title in the interface font when a character has no handwriting', async () => {
    const { paints } = stubCanvas()

    await renderPlaylistCoverBase64({ title: 'Кино + Sade', way: 'mix' })

    for (const { detail } of texts(paints)) {
      expect(detail).toMatchObject({ font: expect.stringMatching(/^600 .*Rubik/) })
    }
    expect(texts(paints).length).toBeGreaterThan(0)
  })

  it('falls back to the interface font when the handwriting cannot load', async () => {
    stubFonts(() => Promise.reject(new Error('offline')))
    const { paints } = stubCanvas()

    await renderPlaylistCoverBase64({ title: 'Night drive', way: 'ai' })

    expect(texts(paints)[0].detail).toMatchObject({ font: expect.stringContaining('Rubik') })
  })

  it('lowers the quality until the file fits the upload limit', async () => {
    const tooHeavy = 'A'.repeat(400 * 1024)
    const { encode } = stubCanvas([tooHeavy, tooHeavy, 'BBBB'])

    const cover = await renderPlaylistCoverBase64({ title: 'Night drive', way: 'mix' })

    expect(cover).toBe('BBBB')
    expect(encode).toHaveBeenCalledTimes(3)
  })
})
