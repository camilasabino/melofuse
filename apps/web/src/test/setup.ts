import '@testing-library/jest-dom/vitest'
import { loadLocale } from '@/i18n/catalog'
import { useListeningStore } from '@/stores/listening-store'
import { usePlaylistRunStore } from '@/stores/playlist-run-store'

beforeAll(async () => {
  await Promise.all([loadLocale('es'), loadLocale('pt')])
})

HTMLDialogElement.prototype.showModal ??= function showModal(
  this: HTMLDialogElement,
) {
  this.setAttribute('open', '')
}

HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  if (!this.hasAttribute('open')) {
    return
  }
  this.removeAttribute('open')
  this.dispatchEvent(new Event('close'))
}

window.scrollTo = () => {}

afterEach(() => {
  usePlaylistRunStore.getState().discard()
  useListeningStore.getState().reset()
  sessionStorage.clear()
})
