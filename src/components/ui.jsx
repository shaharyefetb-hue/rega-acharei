import { isRtl, t } from '../lib/i18n.js'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, CircleHelp } from 'lucide-react'

const Chevron = isRtl ? ChevronLeft : ChevronRight
const BACK = isRtl ? '→' : '←'
const FWD = isRtl ? '←' : '→'

// Shared building blocks. Everything is big, labelled with words,
// and always in the same place, so the app is easy for everyone.

export function Screen({ children, withBottomBar = false }) {
  return <main className={withBottomBar ? 'screen with-bottom-bar' : 'screen'}>{children}</main>
}

export function ScreenTitle({ title, explain }) {
  return (
    <header className="screen-title">
      <h1>{title}</h1>
      {explain && <p className="explain">{explain}</p>}
    </header>
  )
}

// icon: an icon component (lucide) – or, on screens not yet moved over, an emoji.
export function MenuButton({ icon, label, hint, onClick, variant = 'normal' }) {
  const Icon = typeof icon === 'string' ? null : icon
  return (
    <button type="button" className={`menu-button ${variant}`} onClick={onClick}>
      {Icon ? (
        <span className="menu-icon-box" aria-hidden="true"><Icon strokeWidth={2} /></span>
      ) : (
        <span className="menu-icon" aria-hidden="true">{icon}</span>
      )}
      <span className="menu-text">
        <span className="menu-label">{label}</span>
        {hint && <span className="menu-hint">{hint}</span>}
      </span>
      {Icon && variant !== 'danger' && <Chevron className="menu-chevron" aria-hidden="true" />}
    </button>
  )
}

export function HelpBox({ text }) {
  const [open, setOpen] = useState(false)
  if (!text) return null
  return (
    <div className="help">
      <button type="button" className="help-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <CircleHelp className="inline-icon" aria-hidden="true" /> {open ? t('סגירת ההסבר') : t('איך עושים את זה?')}
      </button>
      {open && <p className="help-text">{text}</p>}
    </div>
  )
}

export function ProgressBar({ current, total }) {
  return (
    <div className="progress" role="progressbar" aria-label={t('התקדמות')} aria-valuemin={1} aria-valuemax={total} aria-valuenow={current}>
      <div className="progress-label">{t('שלב {0} מתוך {1}', [current, total])}</div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${(current / total) * 100}%` }} />
      </div>
    </div>
  )
}

// The bottom bar never moves: "Back" at the start (right in Hebrew), the big "Next" at the end.
export function BottomBar({ onBack, onNext, nextLabel = t('הבא'), nextVariant = 'primary' }) {
  return (
    <nav className="bottom-bar">
      {onBack && (
        <button type="button" className="back-button" onClick={onBack}>
          <span aria-hidden="true">{BACK}</span> {t('חזור')}
        </button>
      )}
      {onNext && (
        <button type="button" className={`next-button ${nextVariant}`} onClick={onNext}>
          {nextLabel} <span aria-hidden="true">{FWD}</span>
        </button>
      )}
    </nav>
  )
}

export function ComingSoon({ items }) {
  return (
    <section className="coming-soon">
      <p className="coming-title">{t('מה יהיה כאן:')}</p>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="coming-note">{t('החלק הזה ייבנה בשלבים הבאים. בינתיים אפשר ללחוץ "הבא".')}</p>
    </section>
  )
}
