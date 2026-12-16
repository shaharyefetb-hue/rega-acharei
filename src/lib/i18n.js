// Languages. Hebrew is the source text: every on-screen string is written in Hebrew
// and wrapped in t(). Other languages are dictionaries keyed by that Hebrew text
// (src/locales/<lang>.js). A missing translation falls back to Hebrew.
//
// The language is read once when the app loads. Changing it saves the choice and
// reloads the app, so even lists built when the code loads come out in the new language.
import en from '../locales/en.js'

const KEY = 'rega-lang'
const DICTS = { en }

export const LANGS = {
  he: { name: 'עברית', dir: 'rtl', locale: 'he-IL', speech: 'he-IL' },
  en: { name: 'English', dir: 'ltr', locale: 'en-GB', speech: 'en-GB' }
}

function readLang() {
  try {
    const saved = localStorage.getItem(KEY)
    return LANGS[saved] ? saved : 'he'
  } catch {
    return 'he'
  }
}

export const lang = readLang()
export const info = LANGS[lang]
export const isRtl = info.dir === 'rtl'

const HE = /[֐-׿]/
const reported = new Set()

function fill(text, vars) {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m))
}

function lookup(he) {
  if (lang === 'he') return he
  const hit = DICTS[lang][he]
  if (hit != null) return hit
  if (HE.test(he) && !reported.has(he)) {
    reported.add(he)
    console.warn('[i18n] missing ' + lang + ':', he)
  }
  return he
}

// t('שלב {0} מתוך {1}', [3, 9])
export function t(he, vars) {
  return fill(lookup(he), vars)
}

// Both languages, for what goes to the insurance company: "Name / שם".
// In Hebrew it is just the Hebrew.
export function tb(he, vars) {
  const h = fill(he, vars)
  if (lang === 'he') return h
  const other = fill(lookup(he), vars)
  return other === h ? h : `${other} / ${h}`
}

export function setLang(next) {
  if (!LANGS[next] || next === lang) return
  try { localStorage.setItem(KEY, next) } catch { /* private mode: stays Hebrew */ }
  window.location.reload()
}

export function applyDocumentLang() {
  document.documentElement.lang = lang
  document.documentElement.dir = info.dir
}
