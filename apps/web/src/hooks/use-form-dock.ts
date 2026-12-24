import { useMediaQuery } from '@/hooks/use-media-query'
import { useOnScreenKeyboard } from '@/hooks/use-on-screen-keyboard'

// Wherever the second column falls below the first, on screens tall enough to spare the room.
const FORM_DOCK_QUERY = '(max-width: 74.5rem) and (min-height: 31.3125rem)'

export function useFormDock(enabled: boolean): boolean {
  const hasDockRoom = useMediaQuery(FORM_DOCK_QUERY)
  const keyboardOpen = useOnScreenKeyboard()

  return enabled && hasDockRoom && !keyboardOpen
}
