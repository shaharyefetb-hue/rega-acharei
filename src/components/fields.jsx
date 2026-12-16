import { t } from '../lib/i18n.js'
import { Copy, Eraser, Sparkles } from 'lucide-react'
import { useId, useState } from 'react'

// Big, clearly labelled form fields. Nothing is ever "required" –
// a missing field never blocks moving on.

export function TextField({ label, value, onChange, type = 'text', inputMode, hint, warning, multiline, list, placeholder, auto, dir }) {
  const id = useId()
  const common = {
    id,
    value: value || '',
    onChange: (e) => onChange(e.target.value),
    placeholder,
    autoComplete: 'off',
    dir
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea {...common} rows={5} />
      ) : (
        <input {...common} type={type} inputMode={inputMode} list={list} dir={type === 'tel' ? 'ltr' : undefined} />
      )}
      {warning && <p className="field-warning">{warning}</p>}
      {auto && value && !warning && (
        <p className="field-auto"><Sparkles className="inline-icon" aria-hidden="true" /> {t('מולא לבד מהסריקה. כדאי לבדוק שזה נכון')}</p>
      )}
      {hint && !warning && !(auto && value) && <p className="field-hint">{hint}</p>}
    </div>
  )
}

export function YesNo({ question, value, onChange, yesLabel = t('כן'), noLabel = t('לא') }) {
  return (
    <div className="field">
      <p className="field-question">{question}</p>
      <div className="yes-no">
        <button
          type="button"
          className={`choice ${value === 'yes' ? 'selected ok' : ''}`}
          onClick={() => onChange(value === 'yes' ? null : 'yes')}
          aria-pressed={value === 'yes'}
        >
          {yesLabel}
        </button>
        <button
          type="button"
          className={`choice ${value === 'no' ? 'selected neutral' : ''}`}
          onClick={() => onChange(value === 'no' ? null : 'no')}
          aria-pressed={value === 'no'}
        >
          {noLabel}
        </button>
      </div>
    </div>
  )
}

// Shown under a scan while its details are being read, and after.
// "What was read" can be opened, to check (and to help fix problems).
// Copies "what was read" with every letter and digit hidden – safe to send for help.
function CopyReport({ report }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report)
      setCopied(true)
    } catch {
      window.prompt(t('להעתיק מכאן:'), report)
    }
  }
  return (
    <div className="ocr-report">
      <button type="button" className="text-button" onClick={copy}>
        {copied ? t('✓ הועתק. אפשר להדביק בהודעה') : <><Copy className="inline-icon" aria-hidden="true" /> {t('להעתיק לבדיקה (בלי פרטים אישיים)')}</>}
      </button>
      <p className="field-hint">{t('כל האותיות והספרות מוחלפות בסימנים. נשאר רק איפה כל דבר נמצא על המסמך.')}</p>
    </div>
  )
}

// "Clear" – empties every detail read from this document, after one "are you sure".
function ClearButton({ onClear }) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <button type="button" className="text-button ocr-clear" onClick={() => setAsking(true)}>
        <Eraser className="inline-icon" aria-hidden="true" /> {t('נקרא לא טוב? לנקות את כל הפרטים שנקראו')}
      </button>
    )
  }
  return (
    <div className="ocr-clear-ask">
      <p>{t('למחוק את כל הפרטים שמולאו מהמסמך הזה? התמונה נשארת.')}</p>
      <div className="ocr-clear-buttons">
        <button type="button" className="ocr-clear-yes" onClick={() => { setAsking(false); onClear() }}>{t('כן, לנקות')}</button>
        <button type="button" className="ocr-clear-no" onClick={() => setAsking(false)}>{t('לא, להשאיר')}</button>
      </div>
    </div>
  )
}

export function OcrNote({ status, onReplace, onClear }) {
  if (!status) return null
  if (status.state === 'reading') {
    return (
      <p className="ocr-note reading" role="status">
        <span className="mini-spinner" aria-hidden="true" /> {t('קוראים את הפרטים מהמסמך... (כ-10 שניות) אפשר להמשיך בינתיים')}
      </p>
    )
  }
  const skipped = status.skipped || []
  return (
    <div className={`ocr-note ${status.state === 'done' ? 'done' : 'none'}`} role="status">
      {status.state === 'done' && (
        <p><Sparkles className="inline-icon" aria-hidden="true" /> {t('מילאנו לבד: {0}. כדאי לבדוק למטה שזה נכון.', [status.filled.join(', ')])}</p>
      )}
      {status.state === 'none' && skipped.length === 0 && (
        <p>{t('לא הצלחנו לקרוא את הפרטים. התמונה שמורה, ואפשר להקליד למטה. כדאי לנסות לצלם שוב: קרוב יותר, בלי השתקפות אור.')}</p>
      )}
      {status.state === 'cleared' && (
        <p><Eraser className="inline-icon" aria-hidden="true" /> {t('הפרטים נוקו. אפשר להקליד אותם למטה, או לצלם את המסמך שוב.')}</p>
      )}
      {status.state === 'error' && (
        <p>{t('קריאת המסמכים לא עבדה בטלפון הזה ({0}). התמונה שמורה, ואפשר להקליד למטה.', [status.error])}</p>
      )}
      {skipped.length > 0 && (
        <>
          <p>{t('בסריקה מצאנו פרטים ששונים ממה שכבר כתוב, ולא שינינו אותם:')}</p>
          <ul className="ocr-skipped">
            {skipped.map((s) => <li key={s}>{s}</li>)}
          </ul>
          {onReplace && (
            <button type="button" className="text-button" onClick={onReplace}>
              {t('להחליף בפרטים מהסריקה')}
            </button>
          )}
        </>
      )}
      {onClear && (status.state === 'done' || skipped.length > 0) && <ClearButton onClear={onClear} />}
      {status.text != null && (
        <details className="ocr-raw">
          <summary>{t('מה האפליקציה קראה מהמסמך?')}</summary>
          <pre dir="auto">{status.text.trim() || t('(לא נקרא שום טקסט)')}</pre>
          {status.report && <CopyReport report={status.report} />}
        </details>
      )}
    </div>
  )
}

export function SavedNote() {
  return (
    <p className="saved-note" role="status">
      <span aria-hidden="true">✓</span> {t('הכול נשמר לבד בטלפון')}
    </p>
  )
}
