import { describe, expect, it } from 'vitest'
import { injectLocalePreload } from './locale-preload.ts'

describe('locale preload injection', () => {
  it('adds an early modulepreload for the resolved locale', () => {
    const html = injectLocalePreload(
      '<html><head><script type="module" src="/assets/index.js"></script></head><body></body></html>',
      {
        es: '/assets/es-test.js',
        pt: '/assets/pt-test.js',
      },
    )

    expect(html).toContain("rel = 'modulepreload'")
    expect(html).toContain('/assets/es-test.js')
    expect(html).toContain('/assets/pt-test.js')
    expect(html).toContain('melofuse.locale')
    expect(html).toContain("get('lang')")
    expect(html.indexOf('modulepreload')).toBeLessThan(
      html.indexOf('/assets/index.js'),
    )
  })
})
