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
