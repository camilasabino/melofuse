// Every character of the two Covered By Your Grace files. A single missing one would
// mix two fonts in the same title, so callers switch the whole string instead.
const HANDWRITTEN =
  /^[\u0020-\u0024\u0026-\u007e\u00a0-\u00ac\u00ae-\u010e\u0112-\u0125\u0127-\u0129\u012b\u012c\u012e-\u0130\u0134-\u0137\u0139-\u013c\u013f-\u0149\u014c-\u0151\u0154-\u0164\u0166-\u017e\u0192\u01fc-\u01ff\u0218\u0219\u02c6\u02c7\u02da\u02dc\u02dd\u1e80-\u1e85\u1ef2\u1ef3\u2013\u2014\u2018-\u201a\u201c-\u201e\u2020\u2022\u2026\u2039\u203a\u2044\u20ac\u2122\u2212]*$/

export function isHandwritable(text: string): boolean {
  return HANDWRITTEN.test(text)
}
