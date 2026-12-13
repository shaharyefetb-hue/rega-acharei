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
// `accept` can reject a value (e.g. a title instead of a name) – then the next match is tried.
export function numberedField(text, n, accept = () => true) {
  // A "1" with its dot is sometimes read as "l." "I." or "ו." – only together with the dot,
  // because ו is also a common first letter of Hebrew words.
  const key = String(n)
  const num = key === '1' ? '(?:1|[lIו](?=[.,:]))' : key
  const patterns = [
    new RegExp(`^${num}\\s*[.,:]\\s*(.+)$`),
    new RegExp(`^${num}\\s+([^\\d\\s].*)$`), // the dot was not read: "8 הרצל 10"
    new RegExp(`^(.+?)\\s*[.,:]\\s*${num}$`) // right-to-left reading: "ישראלי .1"
  ]
  // "4a" / "4d" share a row with another field: they may appear in the middle of a line.
  if (/^4[a-d]$/.test(key)) patterns.push(new RegExp(`(?:^|\\s)${key}\\s*[.,:]\\s*(.+)$`, 'i'))
  for (const line of lines(text)) {
    if (TITLE_WORDS.test(line) && !/\d/.test(line)) continue // the card's printed titles
    for (const p of patterns) {
      const m = line.match(p)
      if (m && accept(m[1].trim())) return m[1].trim()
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

// ---------- Israeli driving licence, by its legend ----------
// Front side (as printed on the card – the field number is to the LEFT of its value):
//   title: "רשיון נהיגה DRIVING LICENCE", "מדינת ישראל STATE OF ISRAEL" – never a field
//   1. surname   2. first name   3. date of birth
//   4a. issue date   4b. expiry date   4d. "ID" + ID number   (4b and 4d share a row)
//   5. licence number (a second number may follow on the same row)
//   8. address   9. licence categories (e.g. "A2 B")

// Words that belong to the card's printed titles, never to a name.
const TITLE_WORDS = /מדינת|רשיון|רישיון|נהיגה|משרד|התחבורה|STATE OF|DRIVING|LICEN[CS]E/i

function nameOnly(s) {
  const v = hebrewPart(s)
  return v && !TITLE_WORDS.test(v) ? v : ''
}

// The English spelling printed under a name on the licence ("COHEN"), letters only.
const NOT_NAME_EN = /^(?:ID|OF|STATE|ISRAEL|DRIVING|LICEN[CS]E)$/i
export function englishName(s) {
  if (!s) return ''
  const words = s
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .split(/[\s/]+/)
    .map((w) => w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ''))
    .filter((w) => /^[A-Za-z][A-Za-z'-]+$/.test(w) && !NOT_NAME_EN.test(w))
  return words.join(' ').toUpperCase()
}

const asText = (input) => (typeof input === 'string' ? input : input?.text || '')

// The first run of 5–8 digits in a value (field 5 may be followed by another number).
function firstNumber(value, min = 5, max = 8) {
  for (const run of value.match(/\d[\d -]*\d/g) || []) {
    const d = digitsOnly(run)
    if (d.length >= min && d.length <= max) return d
    if (d.length > max) {
      // Two numbers read as one ("1234567 89"): take the part before the first space.
      const head = digitsOnly(run.split(/\s+/)[0])
      if (head.length >= min && head.length <= max) return head
    }
  }
  return ''
}

// A word that is a field marker: "1." "4d." "4d.ID" "4a.23.03.2018" "5." (OCR may drop or swap the dot).
// "1." "4d.ID" "4a.23.03.2018" or, read right to left, ".1". A bare digit is NOT a marker ("הגפן 4").
const MARKER = /^(?:([1-9]|4\s?[abcd])[.,:·]+|[.,:·]([1-9]|4[abcd])$|(4[abcd])[.,:·]?)(.*)$/i

function markerOf(word) {
  const t = fixDigits(word.text).replace(/^[lI|](?=[.,:])/, '1')
  // Read right to left, the value and the number can come out glued: "כהן.1"
  const glued = /^([א-ת][^.,:]*)[.,:]([1-9]|4[a-d])$/i.exec(t)
  if (glued) return { key: glued[2].toLowerCase(), rest: glued[1].trim() }
  const m = MARKER.exec(t)
  if (!m) return null
  const key = (m[1] || m[2] || m[3]).replace(/\s/g, '').toLowerCase()
  return { key, rest: (m[4] || '').trim() }
}

const hasHebrew = (s) => /[א-ת]/.test(s)

// Reads the numbered fields from word positions: for every marker, the words to its
// right on the same row, up to a big gap or the next marker.
export function licenceFieldsFromLayout(pass) {
  const words = pass.words
    .map((w) => ({ ...w, text: w.text.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim() }))
    .filter((w) => w.text)
    .map((w) => ({ ...w, marker: markerOf(w) }))
  if (!words.length) return {}
  const heights = words.map((w) => w.y1 - w.y0).sort((a, b) => a - b)
  const h = heights[Math.floor(heights.length / 2)] || 20
  const fields = {}
  for (const m of words) {
    if (!m.marker || fields[m.marker.key]) continue
    const cy = (m.y0 + m.y1) / 2
    const row = words
      .filter((w) => w !== m && w.x0 >= m.x0 + (m.x1 - m.x0) * 0.5 && Math.abs((w.y0 + w.y1) / 2 - cy) < h * 0.6)
      .sort((a, b) => a.x0 - b.x0)
    const value = []
    let right = m.x1
    for (const w of row) {
      if (w.marker && !hasHebrew(w.text)) break // the next field on the same row (e.g. 4d after 4b)
      if (w.x0 - right > h * 3) break
      value.push(w)
      right = Math.max(right, w.x1)
    }
    // Hebrew is read right to left: order those words from the right.
    const ordered = value.some((w) => hasHebrew(w.text)) ? [...value].sort((a, b) => b.x0 - a.x0) : value
    const text = [m.marker.rest, ...ordered.map((w) => w.text)].filter(Boolean).join(' ')
    const confs = value.map((w) => w.conf).filter((c) => typeof c === 'number')
    const conf = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : m.conf ?? 50
    // Under fields 1 and 2 the name is printed again in English: the words on the next line down,
    // above the next field.
    let english = ''
    let englishConf = 0
    if (m.marker.key === '1' || m.marker.key === '2') {
      const nextCy = Math.min(...words.filter((w) => w.marker && (w.y0 + w.y1) / 2 > cy + h * 0.5).map((w) => (w.y0 + w.y1) / 2), Infinity)
      const below = words
        .filter((w) => {
          const wy = (w.y0 + w.y1) / 2
          return !w.marker && w.x0 >= m.x0 + (m.x1 - m.x0) * 0.5 && wy > cy + h * 0.5 && wy < Math.min(cy + h * 2.4, nextCy - h * 0.5)
        })
        .sort((a, b) => a.x0 - b.x0)
      const latin = [...value, ...below].filter((w) => englishName(w.text))
      english = englishName(latin.map((w) => w.text).join(' '))
      const ec = latin.map((w) => w.conf).filter((c) => typeof c === 'number')
      englishConf = ec.length ? ec.reduce((a, b) => a + b, 0) / ec.length : 50
    }
    if (text || english) fields[m.marker.key] = { text, conf, english, englishConf, words: value.length ? [m.marker.rest, ...value.map((w) => w.text)] : [m.marker.rest] }
  }
  return fields
}

function fromLayout(input) {
  const out = { surname: '', first: '', surnameEn: '', firstEn: '', idNumber: '', license: '', address: '' }
  const best = { surname: -1, first: -1, surnameEn: -1, firstEn: -1 }
  for (const pass of input?.passes || []) {
    const f = licenceFieldsFromLayout(pass)
    // Names: when the two readings disagree, keep the one the reader was surer of.
    for (const [key, field] of [['1', 'surname'], ['2', 'first']]) {
      const v = nameOnly(f[key]?.text || '')
      const conf = f[key]?.conf ?? 0
      if (v && conf > best[field]) {
        out[field] = v
        best[field] = conf
      }
      const en = f[key]?.english || ''
      const enConf = f[key]?.englishConf ?? 0
      if (en && enConf > best[field + 'En']) {
        out[field + 'En'] = en
        best[field + 'En'] = enConf
      }
    }
    if (!out.idNumber && f['4d']) out.idNumber = findIds(fixDigits(f['4d'].text))[0] || ''
    // Field 5: the number right next to the marker.
    if (!out.license && f['5']) out.license = firstNumber(fixDigits(f['5'].words.filter(Boolean)[0] || '')) || firstNumber(fixDigits(f['5'].text))
    if (!out.address && f['8']) {
      const a = cleanText(f['8'].text)
      if (a.length >= 4 && hasHebrew(a)) out.address = a
    }
  }
  return out
}

// English name in the plain text: after a "/" on the field's line, or the next line.
function englishOfField(text, n) {
  const all = lines(text)
  for (let i = 0; i < all.length; i++) {
    if (!nameOnly(numberedField(all[i], n, nameOnly))) continue
    const same = englishName(all[i].split('/').slice(1).join(' '))
    if (same) return same
    const next = all[i + 1] || ''
    if (next && !/[א-ת\d]/.test(next)) {
      const en = englishName(next)
      if (en) return en
    }
  }
  return ''
}

function fromText(raw) {
  const text = fixDigits(asText(raw))
  const surname = nameOnly(numberedField(text, 1, nameOnly))
  const first = nameOnly(numberedField(text, 2, nameOnly))
  const ids = findIds(numberedField(text, '4d', (v) => findIds(v).length > 0)).concat(findIds(text))
  const address = cleanText(numberedField(text, 8, (v) => hasHebrew(v) && v.length >= 4))
  return {
    surname,
    first,
    surnameEn: englishOfField(text, 1),
    firstEn: englishOfField(text, 2),
    idNumber: ids[0] || '',
    license: firstNumber(numberedField(text, 5, (v) => !!firstNumber(v))),
    address: address.length >= 4 && hasHebrew(address) ? address : ''
  }
}

// Positions first (most reliable), then the plain text for anything still missing.
export function parseDrivingLicence(input) {
  const layout = fromLayout(input)
  const text = fromText(asText(input))
  const r = {
    // Surname (1) and first name (2) are taken separately, each from wherever it was read.
    name: [layout.first || text.first, layout.surname || text.surname].filter(Boolean).join(' '),
    nameEn: [layout.firstEn || text.firstEn, layout.surnameEn || text.surnameEn].filter(Boolean).join(' '),
    idNumber: layout.idNumber || text.idNumber,
    license: layout.license || text.license,
    address: layout.address || text.address
  }
  // The licence number is never the ID number.
  if (r.license && r.idNumber && r.license.padStart(9, '0') === r.idNumber) r.license = ''
  return r
}

export function parseIdCard(raw) {
  const text = fixDigits(asText(raw))
  const surname = hebrewPart(valueAfter(text, ['שם המשפחה', 'שם משפחה']))
  const first = hebrewPart(valueAfter(text, ['שם פרטי']))
  return {
    name: [first, surname].filter(Boolean).join(' '),
    idNumber: findIds(text)[0] || ''
  }
}

export function parseCarLicence(raw) {
  const text = fixDigits(asText(raw))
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
  const text = fixDigits(asText(raw))
  return {
    company: findCompany(text),
    policy: findPolicy(text),
    plate: findPlate(text)
  }
}

export function parsePlatePhoto(raw) {
  const text = fixDigits(asText(raw))
  return { plate: findPlate(text, { preferLabel: false }) }
}
