import { z } from 'zod'

const STORAGE_KEY = 'melofuse.playbackPreference'

const PlaybackPreferenceSchema = z.object({
  mode: z.enum(['here', 'device']).nullable(),
  deviceId: z.string().min(1).nullable(),
})

export type PlaybackPreference = Readonly<z.infer<typeof PlaybackPreferenceSchema>>
export type ListenMode = NonNullable<PlaybackPreference['mode']>

const NO_PREFERENCE: PlaybackPreference = { mode: null, deviceId: null }

export function readPlaybackPreference(): PlaybackPreference {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null')
    const parsed = PlaybackPreferenceSchema.safeParse(stored)
    return parsed.success ? parsed.data : NO_PREFERENCE
  } catch {
    return NO_PREFERENCE
  }
}

export function rememberPlaybackPreference(change: Partial<PlaybackPreference>): void {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...readPlaybackPreference(), ...change }),
    )
  } catch {
    return
  }
}

export function forgetPlaybackPreference(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    return
  }
}
