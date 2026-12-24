import { useLocation, useNavigationType } from 'react-router-dom'

export type OpenedFromHomeState = Readonly<{ openPlaylistId: string }>

export function useOpenedFromHome(): string | null {
  const { state } = useLocation() as { state: Partial<OpenedFromHomeState> | null }
  const isReturning = useNavigationType() === 'POP'

  return isReturning ? null : (state?.openPlaylistId ?? null)
}
