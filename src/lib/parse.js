import { INSURANCE_COMPANIES, isValidIsraeliId } from './format.js'

// Turns the raw text read from a scanned document into form fields.
// OCR is never perfect, so everything here is "best effort": numbers are checked
// (e.g. the ID check digit) and the user always sees and can fix what was filled.

const HEBREW_NAME = /[א-ת][א-ת'"׳״\- ]*[א-ת'"׳״]/

function lines(text) {
  return text
    .replace(/[‎‏‪-‮⁦-⁩]/g, '') // invisible direction marks
    .split(/\r?\n/)
    .map((l) => l.replace(/[|_~=]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

// OCR often confuses look-alike characters inside numbers: O→0, l/I→1, S→5, B→8.
// Only tokens that are mostly digits are fixed, so Hebrew and English words stay as they are.
export function fixDigits(text) {
  return text.replace(/[0-9OoIl|SB]{5,}/g, (tok) => {
    const digits = (tok.match(/\d/g) || []).length
    if (digits / tok.length < 0.6) return tok
    return tok.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/S/g, '5').replace(/B/g, '8')
  })
}

function digitsOnly(s) {
  return s.replace(/\D/g, '')
}

// All valid Israeli ID numbers in the text (8–9 digits, check digit OK).
export function findIds(text) {
  const found = []
  const runs = text.replace(/[‎‏‪-‮⁦-⁩]/g, '').match(/\d[\d \-]{6,12}\d/g) || []
  for (const run of runs) {
    const d = digitsOnly(run)
    const candidates = d.length >= 8 && d.length <= 9 ? [d] : []
    // A long run may hide an ID inside it (e.g. glued to another number).
    if (d.length > 9) for (let i = 0; i + 9 <= d.length; i++) candidates.push(d.slice(i, i + 9))
    for (const c of candidates) {
      const id = c.padStart(9, '0')
      if (isValidIsraeliId(id) && !/^0+$/.test(id) && !found.includes(id)) found.push(id)
    }
  }
  return found
}

// The value of a numbered field on an Israeli licence, e.g. "1. ישראלי" or "ישראלי .1".
export function numberedField(text, n) {
  // A "1" at the start of a line is often read as l, I or the Hebrew letter ו.
  const num = n === 1 ? '[1lIו]' : String(n).replace('.', '\\.')
  const patterns = [
    new RegExp(`^${num}\\s*[.,:]\\s*(.+)$`),
    new RegExp(`^${num}[.,:]?([א-ת].*)$`), // no space at all: "1.ישראלי"
    new RegExp(`^${num}\\s+([^\\d\\s].*)$`), // the dot was not read: "8 הרצל 10"
    new RegExp(`^(.+?)\\s*[.,:]\\s*${num}$`),
    new RegExp(`^(.+?)\\s+${num}\\s*[.,:]?$`)
  ]
  for (const line of lines(text)) {
    for (const p of patterns) {
      const m = line.match(p)
      if (m) return m[1].trim()
    }
  }
  return ''
}

function hebrewPart(s) {
  if (!s) return ''
  const before = s.split('/')[0]
  const m = before.match(HEBREW_NAME)
  return m ? m[0].replace(/\s+/g, ' ').trim() : ''
}

// The value written after a label, on the same line or the next one.
export function valueAfter(text, labels) {
  const ls = lines(text)
  for (let i = 0; i < ls.length; i++) {
    for (const label of labels) {
      const idx = ls[i].indexOf(label)
      if (idx === -1) continue
      const rest = ls[i].slice(idx + label.length).replace(/^[\s:.\-–]+/, '').trim()
      if (rest) return rest
      if (ls[i + 1]) return ls[i + 1]
    }
  }
  return ''
}

// Israeli plate: 7 digits (12-345-67) or 8 digits (123-45-678).
export function formatPlate(d) {
  if (d.length === 7) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`
  if (d.length === 8) return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`
  return d
}

export function findPlate(text, { preferLabel = true } = {}) {
  const pick = (s) => {
    const runs = s.match(/\d{2,3}[\s\-.]?\d{2,3}[\s\-.]?\d{2,3}/g) || []
    for (const r of runs) {
      const d = digitsOnly(r)
      if (d.length === 7 || d.length === 8) return formatPlate(d)
    }
    return ''
  }
  if (preferLabel) {
    const labelled = valueAfter(text, ['מספר רישוי', 'מס. רישוי', 'מס רישוי', 'מספר רכב', 'מס. רכב', 'מס רכב', 'רכב מס'])
    const fromLabel = pick(labelled)
    if (fromLabel) return fromLabel
  }
  return pick(text)
}

const COMPANY_ALIASES = {
  'הראל': ['הראל', 'harel'],
  'מגדל': ['מגדל', 'migdal'],
  'כלל': ['כלל ביטוח', 'clal'],
  'הפניקס': ['הפניקס', 'פניקס', 'phoenix', 'fnx'],
  'מנורה מבטחים': ['מנורה', 'menora'],
  'איילון': ['איילון', 'ayalon'],
  'ביטוח ישיר': ['ביטוח ישיר', 'ישיר', 'idi', 'direct'],
  'AIG': ['aig'],
  'ליברה': ['ליברה', 'libra'],
  'הכשרה': ['הכשרה', 'hachshara'],
  'שומרה': ['שומרה', 'shomera'],
  '9 מיליון': ['9 מיליון', 'מיליון'],
  'ווישור': ['ווישור', 'wesure']
}

export function findCompany(text) {
  const t = text.toLowerCase()
  for (const name of INSURANCE_COMPANIES) {
    const aliases = COMPANY_ALIASES[name] || [name]
    if (aliases.some((a) => t.includes(a.toLowerCase()))) return name
  }
  return ''
}

function findPolicy(text) {
  const labelled = valueAfter(text, ['מספר פוליסה', 'מס. פוליסה', 'מס פוליסה', 'פוליסה מס', 'פוליסה'])
  const m = labelled.match(/\d[\d\/\-]{4,}\d/)
  return m ? m[0] : ''
}

function cleanText(s) {
  return s.replace(/[^א-תa-zA-Z0-9'"׳״\-,. ]/g, ' ').replace(/\s+/g, ' ').trim()
}

// ---------- per document ----------

export function parseDrivingLicence(raw) {
  const text = fixDigits(raw)
  const surname = hebrewPart(numberedField(text, 1))
  const first = hebrewPart(numberedField(text, 2))
  const ids = findIds(text)
  // Licence number: field 5 (5–8 digits), and not the ID number.
  let licence = digitsOnly(numberedField(text, 5))
  if (licence.length < 5 || licence.length > 8 || ids.includes(licence.padStart(9, '0'))) licence = ''
  const address = cleanText(numberedField(text, 8))
  return {
    name: [first, surname].filter(Boolean).join(' '),
    idNumber: ids[0] || '',
    license: licence,
    address: address.length >= 4 ? address : ''
  }
}

export function parseIdCard(raw) {
  const text = fixDigits(raw)
  const surname = hebrewPart(valueAfter(text, ['שם המשפחה', 'שם משפחה']))
  const first = hebrewPart(valueAfter(text, ['שם פרטי']))
  return {
    name: [first, surname].filter(Boolean).join(' '),
    idNumber: findIds(text)[0] || ''
  }
}

export function parseCarLicence(raw) {
  const text = fixDigits(raw)
  const ids = findIds(text)
  const word = (labels) => {
    const v = hebrewPart(valueAfter(text, labels)) || cleanText(valueAfter(text, labels)).split(' ').slice(0, 3).join(' ')
    return v.length >= 2 || /\d/.test(v) ? v : '' // a model can be just "3"
  }
  return {
    plate: findPlate(text),
    make: word(['תוצר', 'יצרן', 'שם יצרן']),
    model: word(['דגם', 'כינוי מסחרי']),
    color: word(['צבע']),
    ownerName: hebrewPart(valueAfter(text, ['שם הבעלים', 'שם בעלים', 'בעלים'])),
    ownerId: ids[0] || ''
  }
}

export function parseInsurance(raw) {
  const text = fixDigits(raw)
  return {
    company: findCompany(text),
    policy: findPolicy(text),
    plate: findPlate(text)
  }
}

export function parsePlatePhoto(raw) {
  const text = fixDigits(raw)
  return { plate: findPlate(text, { preferLabel: false }) }
}
