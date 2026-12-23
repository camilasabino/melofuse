import { Check } from 'lucide-react'

export type RunLampState =
  'recording' | 'ready' | 'saving' | 'saved' | 'expired' | 'failed'

export function RunLamp({ state }: Readonly<{ state: RunLampState }>) {
  return (
    <span aria-hidden data-lamp={state} className="run-lamp">
      {state === 'saved' ? <Check strokeWidth={4} /> : null}
    </span>
  )
}
