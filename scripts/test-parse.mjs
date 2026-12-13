// Quick checks for the document parsers, with text shaped like real OCR output.
// Run: node scripts/test-parse.mjs
import assert from 'node:assert/strict'
import { findIds, findPlate, parseCarLicence, parseDrivingLicence, parseIdCard, parseInsurance, parsePlatePhoto } from '../src/lib/parse.js'

let passed = 0
const check = (name, fn) => {
  fn()
  passed++
  console.log('ok -', name)
}

check('valid ID found, invalid skipped', () => {
  assert.deepEqual(findIds('מספר 123456789 ואז 000000018'), ['000000018'])
  assert.deepEqual(findIds('ID 0 0000001 8'), ['000000018'])
})

check('driving licence – numbered fields, both directions', () => {
  const text = [
    'מדינת ישראל רישיון נהיגה',
    '1. ישראלי / ISRAELI',
    'ישראל .2',
    '3. 01/01/1980',
    '4a. 01/01/2020 4b. 01/01/2030',
    '4d. 000000018',
    '5. 1234567',
    '8. הרצל 10 חולון'
  ].join('\n')
  const r = parseDrivingLicence(text)
  assert.equal(r.name, 'ישראל ישראלי')
  assert.equal(r.idNumber, '000000018')
  assert.equal(r.license, '1234567')
  assert.equal(r.address, 'הרצל 10 חולון')
})

check('real OCR output from the test licence (missing dot)', () => {
  const r = parseDrivingLicence('1. ישראלי\n\n2. ישראל\n13ח₪= > >>\n2 ...40\n5. 7654321\n8 הרצל 10 חולון\n')
  assert.equal(r.name, 'ישראל ישראלי')
  assert.equal(r.license, '7654321')
  assert.equal(r.address, 'הרצל 10 חולון')
})

check('typical OCR mistakes: O for 0, l for 1, ו for 1, no space', () => {
  const r = parseDrivingLicence('ו. ישראלי ISRAELI\n2.ישראל\n4d. 12345678Z\n4d. l2345678Z\n4d. 1234S6782\n5. 76S432l')
  assert.equal(r.name, 'ישראל ישראלי')
  assert.equal(r.idNumber, '123456782')
  assert.equal(r.license, '7654321')
})

check('real card layout as text: title is never the name, two numbers on row 5', () => {
  const text = [
    'רשיון נהיגה DRIVING LICENCE',
    'מדינת ישראל STATE OF ISRAEL 1',
    'מדינת ישראל .2',
    '1. כהן',
    '2. דנה',
    '3. 05.03.1975',
    '4a.23.03.2018',
    '4b.04.04.2028 4d.ID 123456782',
    '5. 7654321 0428',
    '8. הרצל 10 חולון',
    '9. B'
  ].join('\n')
  const r = parseDrivingLicence(text)
  assert.equal(r.name, 'דנה כהן')
  assert.equal(r.idNumber, '123456782')
  assert.equal(r.license, '7654321')
  assert.equal(r.address, 'הרצל 10 חולון')
})

check('real engine output from a card in the real layout ("כהן.1" glued, right to left)', () => {
  const text = ')*   DRIVING LICENCE רשיון   נהיגה  lll\nSTATE OF ISRAEL מדינת   ישראל\n\n כהן.1\n\nCOHEN\n2. דנה\n\nDANA\n3. 05.03.1975   |\n\n4a.23.03.2018\n4b.04.04.2028     4d.ID 123456782\n5. 7654321      0428\n8. הרצל 10 חולון\n'
  const r = parseDrivingLicence(text)
  assert.deepEqual(r, { name: 'דנה כהן', nameEn: 'DANA COHEN', idNumber: '123456782', license: '7654321', address: 'הרצל 10 חולון' })
})

check('real engine word positions: ".1" marker, digit inside the address, misread 2nd pass', () => {
  const parse = (list) =>
    list.map((s) => {
      const [text, box] = s.split('@')
      const [a, b] = box.split('-')
      const [x0, y0] = a.split(',').map(Number)
      const [x1, y1] = b.split(',').map(Number)
      return { text, x0, y0, x1, y1 }
    })
  const pass1 = parse(['לוי@863,379-914,424', '.1@764,380-805,424', 'LEVI@861,451-941,481', 'RACHEL@862,600-1018,630', '2.@761,534-806,577', '‏רחל‎@860,533-951,577',
    '3.@762,666-806,709', '05.03.1958@861,668-1143,709', '4a.23.03.2018@1431,750-1793,791', '4b.04.04.2028@762,832-1127,874',
    '4d.ID@1432,832-1568,874', '000000018@1588,832-1870,873', '5.@764,918-807,962', '1234567@866,920-1080,962', '0731@1498,924-1600,961',
    '8.@764,1006-807,1049', '‏הגפן@1061,1019-1157,1060', '4@1010,1008-1039,1049', 'רעננה‎@864,1019-991,1052'])
  const pass2 = parse(['1.@763,380-805,424', 'הלס@863,379-1016,438', '2.@761,534-806,577', 'רחל@860,533-951,577', '8.@764,1006-807,1049', 'רעננה@864,1019-991,1052', '4@1010,1008-1039,1049', 'oan@1061,1019-1157,1060'])
  const r = parseDrivingLicence({ text: '', passes: [{ words: pass1 }, { words: pass2 }] })
  assert.deepEqual(r, { name: 'רחל לוי', nameEn: 'RACHEL LEVI', idNumber: '000000018', license: '1234567', address: 'הגפן 4 רעננה' })
})

check('real card layout by word positions', () => {
  // Words as the reader returns them: Hebrew values to the right of each field number.
  const W = (text, x0, y0, w = 60, h = 30) => ({ text, x0, y0, x1: x0 + w, y1: y0 + h })
  const pass = {
    width: 2200,
    height: 1400,
    words: [
      W('נהיגה', 1500, 40), W('רשיון', 1600, 40), W('DRIVING', 900, 40), W('LICENCE', 1100, 40),
      W('ישראל', 1400, 100), W('מדינת', 1500, 100), W('STATE', 900, 100), W('ISRAEL', 1100, 100),
      W('1.', 700, 300, 40), W('כהן', 760, 302, 120),
      W('2.', 700, 380, 40), W('דנה', 760, 381, 100),
      W('3.', 700, 460, 40), W('05.03.1975', 760, 460, 220),
      W('4a.23.03.2018', 1300, 540, 300),
      W('4b.04.04.2028', 700, 620, 300), W('4d.ID', 1300, 620, 120), W('123456782', 1440, 621, 260),
      W('5.', 700, 700, 40), W('7654321', 760, 700, 200), W('0428', 1300, 701, 120),
      W('8.', 700, 780, 40), W('חולון', 760, 781, 100), W('10', 880, 781, 40), W('הרצל', 940, 781, 100)
    ]
  }
  const r = parseDrivingLicence({ text: '', passes: [pass] })
  assert.equal(r.name, 'דנה כהן')
  assert.equal(r.idNumber, '123456782')
  assert.equal(r.license, '7654321')
  assert.equal(r.address, 'הרצל 10 חולון')
})

check('English name: after "/" on the same line, or on the next line', () => {
  const a = parseDrivingLicence('1. כהן / COHEN\n2. דנה / DANA\n5. 7654321')
  assert.equal(a.name, 'דנה כהן')
  assert.equal(a.nameEn, 'DANA COHEN')
  const b = parseDrivingLicence('STATE OF ISRAEL מדינת ישראל\n1. בן דוד\nBEN DAVID\n2. אבי\nAVI\n3. 01.01.1970')
  assert.equal(b.name, 'אבי בן דוד')
  assert.equal(b.nameEn, 'AVI BEN DAVID')
})

check('licence number is never the ID', () => {
  const r = parseDrivingLicence('5. 000000018\n4d. 000000018')
  assert.equal(r.license, '')
})

check('ID card', () => {
  const r = parseIdCard('תעודת זהות\nשם משפחה: כהן\nשם פרטי: דנה\nמספר זהות 000000018')
  assert.equal(r.name, 'דנה כהן')
  assert.equal(r.idNumber, '000000018')
})

check('car licence', () => {
  const text = 'רישיון רכב\nמספר רישוי: 12-345-67\nתוצר: טויוטה\nדגם: קורולה\nצבע: לבן\nשם הבעלים: משה לוי\nת.ז 000000018'
  const r = parseCarLicence(text)
  assert.equal(r.plate, '12-345-67')
  assert.equal(r.make, 'טויוטה')
  assert.equal(r.model, 'קורולה')
  assert.equal(r.color, 'לבן')
  assert.equal(r.ownerName, 'משה לוי')
  assert.equal(r.ownerId, '000000018')
})

check('car licence – real OCR output, one-character model', () => {
  const r = parseCarLicence('רישיון רכב\n\nמספר רישוי: 98-765-43\nתוצר: מאזדה\n\nדגם: 3\n\nצבע: כסוף\n')
  assert.equal(r.plate, '98-765-43')
  assert.equal(r.make, 'מאזדה')
  assert.equal(r.model, '3')
  assert.equal(r.color, 'כסוף')
})

check('insurance certificate', () => {
  const r = parseInsurance('הראל חברה לביטוח\nתעודת ביטוח חובה\nמספר פוליסה: 4567891-23\nמספר רכב 123 45 678')
  assert.equal(r.company, 'הראל')
  assert.equal(r.policy, '4567891-23')
  assert.equal(r.plate, '123-45-678')
})

check('plate photo', () => {
  assert.equal(parsePlatePhoto('IL\n12 345 67').plate, '12-345-67')
  assert.equal(findPlate('nothing here'), '')
})

console.log(`\n${passed} checks passed`)
