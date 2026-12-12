import { useId } from 'react'

// Big, clearly labelled form fields. Nothing is ever "required" –
// a missing field never blocks moving on.

export function TextField({ label, value, onChange, type = 'text', inputMode, hint, warning, multiline, list, placeholder }) {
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
      {hint && !warning && <p className="field-hint">{hint}</p>}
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

export function SavedNote() {
  return (
    <p className="saved-note" role="status">
      <span aria-hidden="true">✓</span> הכול נשמר לבד בטלפון
    </p>
  )
}
