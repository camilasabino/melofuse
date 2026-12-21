export const AI_SESSION_QUERY_KEY = 'ai-session'

export function aiSessionQueryKey(sessionId: string | null) {
  return [AI_SESSION_QUERY_KEY, sessionId] as const
}
