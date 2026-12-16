import { t } from './i18n.js'
// A random, permanent id for this phone – so feedback from the same phone can be
// recognised as the same person. It says nothing about who the person is.
export function ensureDeviceId() {
  let id = localStorage.getItem('deviceId')
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 13)
    localStorage.setItem('deviceId', id)
  }
  return id
}

// "iPhone · iOS 18.2", "Android 15 · SM-S921B" – only the kind of phone, from the browser.
export function deviceDescription() {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad/.exec(ua)
  if (ios) {
    const v = /OS (\d+)[_.](\d+)/.exec(ua)
    return `${ios[0]}${v ? ` · iOS ${v[1]}.${v[2]}` : ''}`
  }
  const android = /Android (\d+(?:\.\d+)?)(?:;[^;)]*)*?;\s*([^;)]+?)\s*(?:Build|\))/.exec(ua)
  if (android) return `Android ${android[1]} · ${android[2]}`
  if (/Android/.test(ua)) return 'Android'
  return /Mac|Windows|Linux/.exec(ua)?.[0] || t('מכשיר אחר')
}
