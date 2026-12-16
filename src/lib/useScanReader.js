import { t } from './i18n.js'
import { useRef, useState } from 'react'
import { readDocument } from './ocr.js'
import { canReadKind, parserFor } from './autofill.js'
import { maskedReport } from './diagnostics.js'

// After a scan is saved: read its text on the phone and fill empty fields.
// get() returns the current record, apply(changes) saves changes,
// autofill(record, kind, text, options) decides what to fill.
export function useScanReader({ get, apply, autofill }) {
  const [ocr, setOcr] = useState({})
  const lastText = useRef({})
  const setFor = (kind, status) => setOcr((s) => ({ ...s, [kind]: status }))

  const onScan = async (kind, blob) => {
    if (!canReadKind(kind)) return
    setFor(kind, { state: 'reading' })
    try {
      const doc = await readDocument(blob)
      lastText.current[kind] = doc
      const { changes, filled, skipped } = autofill(get(), kind, doc)
      if (filled.length) apply(changes)
      const report = maskedReport(doc, parserFor(kind)(doc), kind)
      setFor(kind, { state: filled.length ? 'done' : 'none', filled, skipped, text: doc.text, report })
    } catch (err) {
      console.warn('ocr failed', err)
      setFor(kind, { state: 'error', error: String(err?.message || err).slice(0, 80), skipped: [] })
    }
  }

  // "Replace with the details from the scan" – also overwrites fields that were already filled.
  const onReplace = (kind) => {
    const doc = lastText.current[kind]
    if (doc == null) return
    const { changes, filled } = autofill(get(), kind, doc, { overwrite: true })
    if (filled.length) apply(changes)
    setFor(kind, { state: 'done', filled: filled.length ? filled : [t('אין שינוי')], skipped: [], text: doc.text, report: maskedReport(doc, parserFor(kind)(doc), kind) })
  }

  // "Clear" – empties everything this document filled, when it was read wrong. The photo stays.
  const onClear = (kind) => {
    const { changes, filled } = autofill(get(), kind, '', { clear: true })
    apply(changes)
    setFor(kind, { state: 'cleared', filled, skipped: [], text: ocr[kind]?.text, report: ocr[kind]?.report })
  }

  return { ocr, onScan, onReplace, onClear }
}
