import { act } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

// React Router navigates in a transition, which React renders in short slices.
// Role queries polling meanwhile can starve it, so act() around the release finishes
// the render. The press stays outside it, so the page reacts before the click lands.
export async function clickThroughNavigation(user: UserEvent, element: Element) {
  await user.pointer({ keys: '[MouseLeft>]', target: element })
  await act(() => user.pointer({ keys: '[/MouseLeft]', target: element }))
}
