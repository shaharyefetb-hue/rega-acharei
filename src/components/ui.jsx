import { useState } from 'react'
import { ChevronLeft, CircleHelp } from 'lucide-react'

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
      {Icon && variant !== 'danger' && <ChevronLeft className="menu-chevron" aria-hidden="true" />}
    </button>
  )
}

export function HelpBox({ text }) {
  const [open, setOpen] = useState(false)
  if (!text) return null
  return (
    <div className="help">
      <button type="button" className="help-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <CircleHelp className="inline-icon" aria-hidden="true" /> {open ? 'סגירת ההסבר' : 'איך עושים את זה?'}
      </button>
      {open && <p className="help-text">{text}</p>}
    </div>
  )
}

export function ProgressBar({ current, total }) {
  return (
    <div className="progress" role="progressbar" aria-label="התקדמות" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current}>
      <div className="progress-label">שלב {current} מתוך {total}</div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${(current / total) * 100}%` }} />
      </div>
    </div>
  )
}

// The bottom bar never moves: "Back" on the right, the big "Next" on the left.
export function BottomBar({ onBack, onNext, nextLabel = 'הבא', nextVariant = 'primary' }) {
  return (
    <nav className="bottom-bar">
      {onBack && (
        <button type="button" className="back-button" onClick={onBack}>
          <span aria-hidden="true">→</span> חזור
        </button>
      )}
      {onNext && (
        <button type="button" className={`next-button ${nextVariant}`} onClick={onNext}>
          {nextLabel} <span aria-hidden="true">←</span>
        </button>
      )}
    </nav>
  )
}

export function ComingSoon({ items }) {
  return (
    <section className="coming-soon">
      <p className="coming-title">מה יהיה כאן:</p>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="coming-note">החלק הזה ייבנה בשלבים הבאים. בינתיים אפשר ללחוץ "הבא".</p>
    </section>
  )
}
