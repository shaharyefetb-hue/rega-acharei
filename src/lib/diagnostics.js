// A "what the reader saw" report that can be sent for troubleshooting WITHOUT
// personal details: every Hebrew letter becomes א, every Latin letter x, every digit 0.
// Kept as they are: field numbers ("1." "4d." "5."), the card's printed titles,
// punctuation, and each word's position on the card.

const KEEP = new Set(['ID', 'DRIVING', 'LICENCE', 'LICENSE', 'STATE', 'OF', 'ISRAEL', 'רשיון', 'רישיון', 'נהיגה', 'מדינת', 'ישראל'])
const FIELD_MARK = /^(?:([1-9]|4[abcd])[.,:·]+|[.,:·]([1-9]|4[abcd])|4[abcd])/i
const BIDI = /[‎‏‪-‮⁦-⁩]/g

function maskWord(raw) {
  const t = raw.replace(BIDI, '')
  if (KEEP.has(t.toUpperCase()) || KEEP.has(t)) return t
  const mark = FIELD_MARK.exec(t)
  const head = mark ? mark[0] : ''
  const rest = t.slice(head.length)
  return head + rest.replace(/[א-ת]/g, 'א').replace(/[A-Za-z]/g, 'x').replace(/\d/g, '0')
}

function maskValue(v) {
  return v ? String(v).split(/\s+/).map(maskWord).join(' ') : '(ריק)'
}

// Groups words into rows (by height on the card) and prints each row left to right.
function rows(words) {
  const sorted = [...words].sort((a, b) => a.y0 - b.y0)
  const out = []
  for (const w of sorted) {
    const cy = (w.y0 + w.y1) / 2
    const row = out.find((r) => Math.abs(r.cy - cy) < (w.y1 - w.y0) * 0.6)
    if (row) row.words.push(w)
    else out.push({ cy, words: [w] })
  }
  return out.map((r) => r.words.sort((a, b) => a.x0 - b.x0))
}

export function maskedReport(doc, result, kind) {
  const lines = [`רגע אחרי – בדיקת קריאה (${kind}), בלי פרטים אישיים`]
  if (result) {
    lines.push('מה מולא:')
    for (const [k, v] of Object.entries(result)) lines.push(`  ${k}: ${maskValue(v)}`)
  }
  ;(doc?.passes || []).forEach((pass, n) => {
    const W = pass.width || 1
    lines.push(`קריאה ${n + 1}:`)
    for (const row of rows(pass.words || [])) {
      lines.push('  ' + row.map((w) => `${maskWord(w.text)}@${Math.round((w.x0 / W) * 100)}%,${Math.round(((w.y0 + w.y1) / 2 / (pass.height || W)) * 100)}%`).join('  '))
    }
  })
  return lines.join('\n')
}
