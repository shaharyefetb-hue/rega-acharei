import { formatDateTime } from './format.js'
import { mapLink } from './location.js'

// Builds the accident report: as sections (shared by the PDF and the text message),
// as plain text (WhatsApp), and as a PDF file made on the phone.

export const KIND_LABELS = {
  driverLicenseFront: 'רישיון נהיגה של הנהג השני – קדמי',
  driverLicenseBack: 'רישיון נהיגה של הנהג השני – אחורי',
  driverIdCard: 'תעודת זהות של הנהג השני',
  carLicense: 'רישיון הרכב השני',
  insurance: 'תעודת ביטוח חובה של הנהג השני',
  insuranceExtra: 'פוליסת מקיף / צד ג׳ של הנהג השני',
  otherPlate: 'לוחית הרישוי של הרכב השני',
  myDamage: 'הנזק ברכב שלנו',
  otherDamage: 'הנזק ברכב השני',
  myPlate: 'לוחית הרישוי של הרכב שלנו',
  scene: 'המקום כולו',
  signs: 'תמרורים ורמזורים',
  road: 'סימנים על הכביש',
  more: 'עוד תמונה'
}

const KIND_ORDER = Object.keys(KIND_LABELS)
const DOC_KINDS = ['driverLicenseFront', 'driverLicenseBack', 'driverIdCard', 'carLicense', 'insurance', 'insuranceExtra']

const join = (parts, sep = ' ') => parts.filter(Boolean).join(sep)

export function reportSections(acc, me) {
  const d = acc.driver
  const c = acc.car
  const i = acc.insurance
  const sections = [
    {
      title: 'פרטי התאונה',
      rows: [
        ['מתי', formatDateTime(acc.when)],
        ['איפה', join([acc.place, acc.placeNotes], ' – ')],
        ['מיקום במפה', acc.coords ? mapLink(acc.coords) : ''],
        ['האם היו פצועים', acc.injured === 'yes' ? 'כן' : acc.injured === 'no' ? 'לא' : '']
      ]
    },
    {
      title: 'הנהג השני',
      rows: [
        ['שם', d.name],
        ['שם באנגלית', d.nameEn],
        ['טלפון', d.phone],
        ['תעודת זהות', d.idNumber],
        ['רישיון נהיגה', d.license],
        ['כתובת', d.address]
      ]
    },
    {
      title: 'הרכב השני',
      rows: [
        ['מספר רכב', c.plate],
        ['סוג ודגם', join([c.make, c.model])],
        ['צבע', c.color],
        ['הנהג הוא בעל הרכב', c.driverIsOwner === 'yes' ? 'כן' : c.driverIsOwner === 'no' ? 'לא' : ''],
        ['בעל הרכב', c.driverIsOwner === 'no' ? c.ownerName : ''],
        ['טלפון בעל הרכב', c.driverIsOwner === 'no' ? c.ownerPhone : ''],
        ['ת״ז בעל הרכב', c.driverIsOwner === 'no' ? c.ownerId : '']
      ]
    },
    {
      title: 'הביטוח של הנהג השני',
      rows: [
        ['חברת ביטוח', i.company],
        ['מספר פוליסה', i.policy],
        ['סוכן', i.agentName],
        ['טלפון הסוכן', i.agentPhone]
      ]
    },
    {
      title: 'עדים',
      rows: acc.witnesses
        .filter((w) => w.name || w.phone)
        .map((w, n) => [`עד ${n + 1}`, join([w.name, w.phone], ' – ')])
    },
    {
      title: 'מה קרה',
      rows: [
        ['תיאור', acc.description],
        ['מה הנהג השני אמר', acc.otherSaid]
      ]
    }
  ]
  if (me) {
    sections.push({
      title: 'הפרטים שלי (המדווח/ת)',
      rows: [
        ['שם', me.name],
        ['שם באנגלית', me.nameEn],
        ['טלפון', me.phone],
        ['תעודת זהות', me.idNumber],
        ['רישיון נהיגה', me.license],
        ['מספר רכב', me.plate],
        ['סוג ודגם', me.makeModel],
        ['חברת ביטוח', me.insuranceCompany],
        ['מספר פוליסה', me.policy],
        ['סוכן', join([me.agentName, me.agentPhone], ' – ')]
      ]
    })
  }
  return sections
    .map((s) => ({ ...s, rows: s.rows.filter(([, v]) => v) }))
    .filter((s) => s.rows.length > 0)
}

export function reportText(acc, me) {
  const out = ['🚗 דוח תאונה – נאסף באפליקציה "רגע אחרי"', '']
  for (const s of reportSections(acc, me)) {
    out.push(`*${s.title}*`)
    for (const [label, value] of s.rows) out.push(`${label}: ${value}`)
    out.push('')
  }
  out.push('הצילומים והמסמכים נמצאים בקובץ ה-PDF.')
  return out.join('\n')
}

// Details of "me" for the other driver or a family member.
export function myDetailsText(me) {
  const rows = [
    ['שם', me.name],
    ['שם באנגלית', me.nameEn],
    ['טלפון', me.phone],
    ['תעודת זהות', me.idNumber],
    ['רישיון נהיגה', me.license],
    ['מספר רכב', me.plate],
    ['רכב', join([me.makeModel, me.color])],
    ['חברת ביטוח', me.insuranceCompany],
    ['מספר פוליסה', me.policy],
    ['סוכן ביטוח', join([me.agentName, me.agentPhone], ' – ')]
  ].filter(([, v]) => v)
  return ['הפרטים שלי לצורך התאונה:', ...rows.map(([l, v]) => `${l}: ${v}`)].join('\n')
}

export function reportFileName(acc) {
  const day = (acc.when || '').slice(0, 10) || new Date().toISOString().slice(0, 10)
  return `דוח-תאונה-${day}.pdf`
}

// ---------- sharing ----------

// Opens the phone's mail app with the address, subject and all the details ready – one tap on "send".
// (A mail link cannot attach files: the PDF with the photos is sent from the PDF button.)
export function emailReport(acc, me) {
  const day = (acc.when || '').slice(0, 10).split('-').reverse().join('.')
  const subject = `דוח תאונה${day ? ` – ${day}` : ''}`
  const body = reportText(acc, me) + '\n\nאת הדוח המלא עם הצילומים (PDF) אפשר לשלוח מהכפתור "לשלוח דוח מסודר (PDF)".'
  location.href = `mailto:${encodeURIComponent(me.email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

// Opens the phone's share menu (WhatsApp, email...) with a file.
// Where that is not possible (e.g. a computer), the file is downloaded instead.
export async function shareFile(blob, fileName, title) {
  const file = new File([blob], fileName, { type: blob.type })
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return 'downloaded'
}

// Opens the share menu with text; without one, opens WhatsApp directly.
export async function shareText(text, phone) {
  if (!phone && navigator.share) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled'
    }
  }
  window.open(whatsappLink(text, phone), '_blank', 'noopener')
  return 'whatsapp'
}

// wa.me link, optionally to a specific Israeli number (050-1234567 → 972501234567).
export function whatsappLink(text, phone) {
  let to = ''
  if (phone) {
    to = phone.replace(/\D/g, '')
    if (to.startsWith('0')) to = `972${to.slice(1)}`
  }
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`
}

// ---------- PDF ----------

const PAGE_W = 794 // A4 at 96 dpi
const PAGE_H = 1123
const PAD = 44

const css = {
  page: `width:${PAGE_W}px;height:${PAGE_H}px;padding:${PAD}px;box-sizing:border-box;background:#fff;color:#1a1a1a;direction:rtl;font-family:Arial,"Segoe UI",sans-serif;display:flex;flex-direction:column;`,
  body: 'flex:1;overflow:hidden;display:flex;flex-direction:column;gap:14px;',
  footer: 'font-size:12px;color:#777;text-align:center;padding-top:8px;border-top:1px solid #ddd;margin-top:8px;',
  header: 'background:#1f4e79;color:#fff;border-radius:10px;padding:18px 22px;',
  h1: 'margin:0;font-size:30px;font-weight:700;',
  sub: 'margin:6px 0 0;font-size:15px;opacity:.9;',
  section: 'border:1px solid #cfd8e3;border-radius:10px;overflow:hidden;',
  sectionTitle: 'background:#eaf1f8;color:#1f4e79;font-size:18px;font-weight:700;padding:8px 14px;margin:0;',
  table: 'width:100%;border-collapse:collapse;font-size:15px;',
  th: 'text-align:right;width:30%;padding:7px 14px;color:#555;font-weight:600;vertical-align:top;border-top:1px solid #eef2f6;',
  td: 'text-align:right;padding:7px 14px;vertical-align:top;border-top:1px solid #eef2f6;white-space:pre-wrap;word-break:break-word;',
  photoRow: 'display:flex;gap:12px;',
  figure: 'flex:1;margin:0;border:1px solid #cfd8e3;border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:6px;',
  caption: 'font-size:13px;color:#444;text-align:center;'
}

function el(tag, style, text) {
  const node = document.createElement(tag)
  if (style) node.style.cssText = style
  if (text != null) node.textContent = text
  return node
}

function sectionBlock(s) {
  const box = el('div', css.section)
  box.appendChild(el('p', css.sectionTitle, s.title))
  const table = el('table', css.table)
  for (const [label, value] of s.rows) {
    const tr = el('tr')
    tr.appendChild(el('th', css.th, label))
    const td = el('td', css.td, value)
    if (/^https?:/.test(value)) td.style.direction = 'ltr'
    tr.appendChild(td)
    table.appendChild(tr)
  }
  box.appendChild(table)
  return box
}

const CONTENT_W = PAGE_W - 2 * PAD

// The PDF renderer ignores object-fit, so each image gets an exact size that keeps its shape.
async function photoRowBlock(items, { maxH = 300 } = {}) {
  const row = el('div', css.photoRow)
  const boxW = (items.length === 1 && maxH > 300 ? CONTENT_W : (CONTENT_W - 12) / 2) - 18
  for (const { url, label } of items) {
    const fig = el('figure', css.figure)
    const img = el('img', 'display:block;')
    img.src = url
    try {
      await img.decode()
      const ratio = Math.min(boxW / img.naturalWidth, maxH / img.naturalHeight)
      img.style.width = `${Math.round(img.naturalWidth * ratio)}px`
      img.style.height = `${Math.round(img.naturalHeight * ratio)}px`
    } catch {
      // A broken photo is skipped visually but does not stop the report.
    }
    fig.appendChild(img)
    fig.appendChild(el('figcaption', css.caption, label))
    row.appendChild(fig)
  }
  if (items.length === 1 && maxH <= 300) row.appendChild(el('div', 'flex:1'))
  return row
}

export async function buildPdf(acc, me, photos, onProgress = () => {}) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')])

  const host = el('div', `position:fixed;top:0;left:-${PAGE_W * 2}px;width:${PAGE_W}px;z-index:-1;`)
  document.body.appendChild(host)
  const urls = []
  try {
    const pages = []
    const newPage = () => {
      const page = el('div', css.page)
      const body = el('div', css.body)
      page.appendChild(body)
      page.appendChild(el('div', css.footer, ''))
      host.appendChild(page)
      pages.push(page)
      return body
    }
    let body = newPage()
    const add = (block) => {
      block.style.flexShrink = '0' // blocks keep their size; overflow moves them to a new page
      body.appendChild(block)
      if (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) {
        body.removeChild(block)
        body = newPage()
        body.appendChild(block)
      }
    }

    const header = el('div', css.header)
    header.appendChild(el('p', css.h1, 'דוח תאונת דרכים'))
    header.appendChild(el('p', css.sub, `${formatDateTime(acc.when)}${acc.place ? ` · ${acc.place}` : ''}`))
    add(header)
    for (const s of reportSections(acc, me)) add(sectionBlock(s))

    const sorted = [...photos].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.id - b.id)
    if (sorted.length) {
      add(el('p', 'margin:6px 0 0;font-size:20px;font-weight:700;color:#1f4e79;', `צילומים ומסמכים (${sorted.length})`))
      const toItem = (p) => {
        const url = URL.createObjectURL(p.blob)
        urls.push(url)
        return { url, label: KIND_LABELS[p.kind] || 'תמונה' }
      }
      // Scanned documents: one per row, large enough to read. Photos: two per row.
      const docs = sorted.filter((p) => DOC_KINDS.includes(p.kind)).map(toItem)
      const pics = sorted.filter((p) => !DOC_KINDS.includes(p.kind)).map(toItem)
      for (const d of docs) add(await photoRowBlock([d], { maxH: 460 }))
      for (let n = 0; n < pics.length; n += 2) add(await photoRowBlock(pics.slice(n, n + 2)))
    }

    pages.forEach((page, n) => {
      page.lastChild.textContent = `נוצר באפליקציה "רגע אחרי" · עמוד ${n + 1} מתוך ${pages.length}`
    })

    const pdf = new jsPDF({ unit: 'px', format: [PAGE_W, PAGE_H], hotfixes: ['px_scaling'], compress: true })
    for (let n = 0; n < pages.length; n++) {
      onProgress(n + 1, pages.length)
      const canvas = await html2canvas(pages[n], { scale: 1.6, backgroundColor: '#ffffff', logging: false, useCORS: true })
      if (n > 0) pdf.addPage([PAGE_W, PAGE_H])
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.82), 'JPEG', 0, 0, PAGE_W, PAGE_H)
    }
    return pdf.output('blob')
  } finally {
    host.remove()
    urls.forEach((u) => URL.revokeObjectURL(u))
  }
}
