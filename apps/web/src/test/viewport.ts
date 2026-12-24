export function stubMinWidthQueries(matches: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('min-width') && matches,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
}
