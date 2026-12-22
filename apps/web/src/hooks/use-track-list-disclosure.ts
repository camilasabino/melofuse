import { useState } from 'react'

export const TRACK_PREVIEW_LIMIT = 10

type DisclosureControl = Readonly<{
  expanded: boolean
  onChange: (expanded: boolean) => void
}>

export function useTrackListDisclosure<T>(
  items: readonly T[],
  control?: DisclosureControl,
) {
  const [local, setLocal] = useState(false)
  const expanded = control ? control.expanded : local
  const setExpanded = control ? control.onChange : setLocal
  const collapsible = items.length > TRACK_PREVIEW_LIMIT
  const visible =
    collapsible && !expanded ? items.slice(0, TRACK_PREVIEW_LIMIT) : items

  return {
    visible,
    collapsible,
    expanded,
    toggle: () => setExpanded(!expanded),
    reveal: (index: number) => {
      if (index >= TRACK_PREVIEW_LIMIT) {
        setExpanded(true)
      }
    },
  }
}
