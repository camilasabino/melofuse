import { render } from '@testing-library/react'
import { CreationSymbol } from '@/components/creation/creation-symbol'
import { CREATION_SYMBOLS } from '@/components/creation/creation-symbol-geometry'
import type { CreationMethodId } from '@/lib/creation-methods'

function layerPaths(container: HTMLElement, layer: string) {
  return [...container.querySelectorAll(`g[data-layer="${layer}"] path`)]
}

describe('CreationSymbol', () => {
  it('keeps the approved geometry of the Mix symbol', () => {
    expect(CREATION_SYMBOLS.mix.width).toBe(115)
    expect(CREATION_SYMBOLS.mix.modules.map((module) => module.path)).toEqual([
      'M0 0 L50 50 L0 100 Z',
      'M50 50 L80 20 L80 50 L50 80 Z',
      'M85 0 L100 0 A15 15 0 0 1 115 15 L115 100 L85 100 Z',
    ])
  })

  it('mirrors the lower module of the C across the horizontal axis', () => {
    const [upper, lower] = CREATION_SYMBOLS.ai.modules.map((module) => module.path)
    const mirrored = upper
      .replace(
        /A(\S+) (\S+) (\S+) (\S+) (\S+) (\S+) (\S+)/g,
        (_, rx, ry, rotation, large, sweep, x, y) =>
          `A${rx} ${ry} ${rotation} ${large} ${1 - Number(sweep)} ${x} @${100 - Number(y)}`,
      )
      .replace(/([ML])(\S+) (\S+)/g, (_, command, x, y) => `${command}${x} ${100 - Number(y)}`)
      .replaceAll('@', '')

    expect(lower).toBe(mirrored)
  })

  it.each<[CreationMethodId, string[]]>([
    ['mix', ['stroke-accent', 'stroke-ink', 'stroke-accent']],
    ['discover', ['stroke-ink', 'stroke-accent']],
    ['ai', ['stroke-accent', 'stroke-ink']],
  ])('outlines the %s modules in their assigned colors', (id, strokes) => {
    const { container } = render(<CreationSymbol id={id} />)
    const front = layerPaths(container, 'front')

    expect(front).toHaveLength(strokes.length)
    front.forEach((path, index) => expect(path).toHaveClass(strokes[index]))
  })

  it.each<CreationMethodId>(['mix', 'discover', 'ai'])(
    'draws an ivory and an amber echo behind the %s symbol with the same geometry',
    (id) => {
      const { container } = render(<CreationSymbol id={id} />)
      const layers = [...container.querySelectorAll('g[data-layer]')].map((g) =>
        g.getAttribute('data-layer'),
      )
      const geometry = (layer: string) =>
        layerPaths(container, layer).map((path) => path.getAttribute('d'))

      expect(layers).toEqual(['echo-far', 'echo-near', 'front'])
      expect(geometry('echo-far')).toEqual(geometry('front'))
      expect(geometry('echo-near')).toEqual(geometry('front'))
      for (const path of layerPaths(container, 'echo-far')) {
        expect(path).toHaveClass('stroke-ink')
      }
      for (const path of layerPaths(container, 'echo-near')) {
        expect(path).toHaveClass('stroke-accent')
      }
    },
  )

  it('shares the line-art stroke on every path and stays decorative', () => {
    const { container } = render(<CreationSymbol id="discover" />)

    for (const path of container.querySelectorAll('path')) {
      expect(path).toHaveClass('line-art')
      expect(path).not.toHaveAttribute('stroke-width')
    }
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(container.textContent).toBe('')
  })
})
