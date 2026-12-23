import { useCallback, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { MAX_ARTISTS } from '@melofuse/contracts'
import { useT } from '@/i18n/use-t'
import { api, getApiErrorMessage, type Artist } from '@/lib/api'

export function useArtistPasteList({
  artistCount,
  onResolved,
}: Readonly<{
  artistCount: number
  onResolved: (artists: readonly Artist[]) => void
}>) {
  const t = useT()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (names: string[]) => api.resolveArtists(names),
    onSuccess: (data) => {
      setError(null)
      onResolved(data.artists)
      const unresolved = data.unresolved ?? []
      setText(unresolved.join('\n'))
      if (unresolved.length > 0) {
        setError(t('create.resolveUnresolved', { names: unresolved.join(', ') }))
        return
      }
      setOpen(false)
    },
    onError: (cause) => {
      setError(getApiErrorMessage(cause, t, 'create.resolveError'))
    },
  })

  const clear = useCallback(() => {
    setText('')
    setOpen(false)
    setError(null)
  }, [])

  function resolve() {
    const names = text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    if (names.length === 0) {
      setError(t('create.resolveEmpty'))
      return
    }
    if (artistCount + names.length > MAX_ARTISTS) {
      setError(t('create.resolveTooMany', { max: MAX_ARTISTS }))
      return
    }
    mutation.mutate(names)
  }

  return {
    text,
    setText,
    open,
    toggle: () => setOpen((current) => !current),
    error,
    pending: mutation.isPending,
    resolve,
    clear,
    resetResolution: mutation.reset,
  }
}
