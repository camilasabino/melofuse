import { isHandwritable } from '@/lib/handwriting'

const LONG_REQUEST_LENGTH = 180

// Line breaks have no glyph of their own, so they never force the plain face.
export function lettering(text: string) {
  return {
    'data-plain': isHandwritable(text.replace(/\s+/g, ' ')) ? undefined : '',
    'data-long': text.length > LONG_REQUEST_LENGTH ? '' : undefined,
  }
}
