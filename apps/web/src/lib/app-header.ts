/* How much of the top of the screen the pinned app header covers, in pixels. */
export function appHeaderHeight(): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--app-header-height')
  return Number.parseFloat(value) || 0
}
