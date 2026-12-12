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
export function OcrNote({ status }) {
  if (!status) return null
  if (status.state === 'reading') {
    return (
      <p className="ocr-note reading" role="status">
        <span className="mini-spinner" aria-hidden="true" /> קוראים את הפרטים מהמסמך... אפשר להמשיך בינתיים
      </p>
    )
  }
  if (status.state === 'done') {
    return (
      <p className="ocr-note done" role="status">
        <span aria-hidden="true">✨</span> מילאנו לבד: {status.filled.join(', ')}. כדאי לבדוק למטה שזה נכון.
      </p>
    )
  }
  return (
    <p className="ocr-note none" role="status">
      לא הצלחנו לקרוא פרטים חדשים מהמסמך – התמונה שמורה, ואפשר להקליד למטה.
    </p>
  )
}

export function SavedNote() {
  return (
    <p className="saved-note" role="status">
      <span aria-hidden="true">✓</span> הכול נשמר לבד בטלפון
    </p>
  )
}
