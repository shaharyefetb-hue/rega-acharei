// Israeli ID check digit. Used only for a gentle "worth checking again" hint – never blocks.
export function isValidIsraeliId(value) {
  const digits = String(value).replace(/\D/g, '')
  if (digits.length < 5 || digits.length > 9) return false
  const id = digits.padStart(9, '0')
  let sum = 0
  for (let i = 0; i < 9; i++) {
    let n = Number(id[i]) * ((i % 2) + 1)
    if (n > 9) n -= 9
    sum += n
  }
  return sum % 10 === 0
}

export function formatDateTime(value) {
  if (!value) return ''
  const d = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const date = d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' })
  const time = d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })
  return `${date} בשעה ${time}`
}

export const INSURANCE_COMPANIES = [
  'הראל', 'מגדל', 'כלל', 'הפניקס', 'מנורה מבטחים', 'איילון', 'ביטוח ישיר',
  'AIG', 'ליברה', 'הכשרה', 'שומרה', '9 מיליון', 'ווישור'
]
