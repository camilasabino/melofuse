import { act } from '@testing-library/react'
import App from '@/App'
import {
  forgetVerifiedRoutes,
  verifyRoutesLoadable,
} from '@/lib/runtime-recovery/route-preflight'
import { renderWithProviders } from '@/test/app-harness'

// Loads every lazy chunk and resolves App's React.lazy wrappers up front, so
// assertions never race a cold import against the findBy timeout.
export async function preloadAppRoutes(routes: string[]) {
  await verifyRoutesLoadable()
  forgetVerifiedRoutes()
  for (const route of routes) {
    let unmount = () => {}
    await act(async () => {
      ;({ unmount } = renderWithProviders(<App />, { route }))
    })
    unmount()
  }
}
