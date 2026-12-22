const CHANNEL_NAME = 'melofuse.sessionEnd'

let sharedChannel: BroadcastChannel | null = null

// A single instance per tab: a channel never receives its own messages.
function channel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') {
    return null
  }
  sharedChannel ??= new BroadcastChannel(CHANNEL_NAME)
  return sharedChannel
}

export function announceSessionEnd(): void {
  channel()?.postMessage(null)
}

export function onSessionEndedElsewhere(listener: () => void): () => void {
  const target = channel()
  target?.addEventListener('message', listener)
  return () => target?.removeEventListener('message', listener)
}
