export type NamedTimers<Name extends string> = Readonly<{
  schedule: (name: Name, delayMs: number, run: () => void) => void
  cancel: (...names: Name[]) => void
  cancelAll: () => void
  isPending: (name: Name) => boolean
}>

export function createNamedTimers<Name extends string>(): NamedTimers<Name> {
  const pending = new Map<Name, number>()

  function cancel(...names: Name[]) {
    for (const name of names) {
      window.clearTimeout(pending.get(name))
      pending.delete(name)
    }
  }

  return {
    schedule(name, delayMs, run) {
      cancel(name)
      pending.set(
        name,
        window.setTimeout(() => {
          pending.delete(name)
          run()
        }, delayMs),
      )
    },
    cancel,
    cancelAll: () => cancel(...pending.keys()),
    isPending: (name) => pending.has(name),
  }
}
