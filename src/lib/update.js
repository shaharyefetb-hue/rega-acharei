import { registerSW } from 'virtual:pwa-register'

// Keeps everyone on the latest version without "open the app twice".
// A new version is applied (with a quick reload) only at a safe moment:
// right after the app opens, or when the user is back on the home screen –
// never in the middle of filling in an accident or taking a photo.

const startedAt = Date.now()
let applyUpdate = null

function isSafeMoment() {
  const path = location.hash.replace(/^#/, '') || '/'
  return path === '/' || Date.now() - startedAt < 8000
}

function maybeApply() {
  if (applyUpdate && isSafeMoment()) {
    const apply = applyUpdate
    applyUpdate = null
    apply(true)
  }
}

export function initUpdates() {
  if (!('serviceWorker' in navigator)) return
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      applyUpdate = updateSW
      maybeApply()
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // Look for a new version every hour, and whenever the app comes back to the front.
      setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {})
      })
    }
  })
  window.addEventListener('hashchange', maybeApply)
}

// e.g. "1.0.0 · 13.12.2026" – shown in Settings, so family can say which version they have.
// eslint-disable-next-line no-undef
export const APP_VERSION = `${__APP_VERSION__} · ${__BUILD_DATE__}`
