import { Languages } from 'lucide-react'
import { LANGS, lang, setLang } from '../lib/i18n.js'

// Language names are always written in their own language, so anyone can find theirs.
// compact: one small button to the other language (first screen).
// full: one button per language (settings).
export default function LanguageSwitch({ compact = false }) {
  const codes = Object.keys(LANGS)
  if (compact) {
    const other = codes.find((c) => c !== lang)
    return (
      <button type="button" className="lang-compact" lang={other} dir={LANGS[other].dir} onClick={() => setLang(other)}>
        <Languages className="inline-icon" aria-hidden="true" /> {LANGS[other].name}
      </button>
    )
  }
  return (
    <div className="yes-no lang-choice" role="group" aria-label="Language / שפה">
      {codes.map((c) => (
        <button key={c} type="button" lang={c} dir={LANGS[c].dir}
          className={`choice ${c === lang ? 'selected ok' : ''}`} aria-pressed={c === lang} onClick={() => setLang(c)}>
          {LANGS[c].name}
        </button>
      ))}
    </div>
  )
}
