import { useId } from 'react'

// Big, clearly labelled form fields. Nothing is ever "required" –
// a missing field never blocks moving on.

export function TextField({ label, value, onChange, type = 'text', inputMode, hint, warning, multiline, list, placeholder, auto }) {
  const id = useId()
  const common = {
    id,
    value: value || '',
    onChange: (e) => onChange(e.target.value),
    placeholder,
    autoComplete: 'off'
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
        <p className="field-auto"><span aria-hidden="true">✨</span> מולא לבד מהסריקה – כדאי לבדוק שזה נכון</p>
      )}
      {hint && !warning && !(auto && value) && <p className="field-hint">{hint}</p>}
    </div>
  )
}

export function YesNo({ question, value, onChange, yesLabel = 'כן', noLabel = 'לא' }) {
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
export function OcrNote({ status, onReplace }) {
  if (!status) return null
  if (status.state === 'reading') {
    return (
      <p className="ocr-note reading" role="status">
        <span className="mini-spinner" aria-hidden="true" /> קוראים את הפרטים מהמסמך... (כ-10 שניות) אפשר להמשיך בינתיים
      </p>
    )
  }
  const skipped = status.skipped || []
  return (
    <div className={`ocr-note ${status.state === 'done' ? 'done' : 'none'}`} role="status">
      {status.state === 'done' && (
        <p><span aria-hidden="true">✨</span> מילאנו לבד: {status.filled.join(', ')}. כדאי לבדוק למטה שזה נכון.</p>
      )}
      {status.state === 'none' && skipped.length === 0 && (
        <p>לא הצלחנו לקרוא פרטים מהמסמך – התמונה שמורה, ואפשר להקליד למטה. כדאי לנסות לצלם שוב: קרוב יותר, בלי השתקפות אור.</p>
      )}
      {status.state === 'error' && (
        <p>קריאת המסמכים לא עבדה בטלפון הזה ({status.error}). התמונה שמורה, ואפשר להקליד למטה.</p>
      )}
      {skipped.length > 0 && (
        <>
          <p>בסריקה מצאנו פרטים ששונים ממה שכבר כתוב, ולא שינינו אותם:</p>
          <ul className="ocr-skipped">
            {skipped.map((s) => <li key={s}>{s}</li>)}
          </ul>
          {onReplace && (
            <button type="button" className="text-button" onClick={onReplace}>
              להחליף בפרטים מהסריקה
            </button>
          )}
        </>
      )}
      {status.text != null && (
        <details className="ocr-raw">
          <summary>מה האפליקציה קראה מהמסמך?</summary>
          <pre dir="auto">{status.text.trim() || '(לא נקרא שום טקסט)'}</pre>
        </details>
      )}
    </div>
  )
}

export function SavedNote() {
  return (
    <p className="saved-note" role="status">
      <span aria-hidden="true">✓</span> הכול נשמר לבד בטלפון
    </p>
  )
}
