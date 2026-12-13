import { parseCarLicence, parseDrivingLicence, parseIdCard, parseInsurance, parsePlatePhoto } from './parse.js'

// Fills empty fields from a scanned document. Never overwrites something already
// written. Every filled field is remembered in `autoFilled`, so the form can say
// "filled from the scan – worth checking".

export const FIELD_LABELS = {
  'driver.name': 'שם בעברית',
  'driver.nameEn': 'שם באנגלית',
  'driver.idNumber': 'תעודת זהות',
  'driver.license': 'מספר רישיון',
  'driver.address': 'כתובת',
  'car.plate': 'מספר הרכב',
  'car.make': 'סוג הרכב',
  'car.model': 'דגם',
  'car.color': 'צבע',
  'car.ownerName': 'שם בעל הרכב',
  'car.ownerId': 'ת"ז בעל הרכב',
  'insurance.company': 'חברת הביטוח',
  'insurance.policy': 'מספר הפוליסה'
}

export function parserFor(kind) {
  if (kind === 'driverLicenseFront' || kind === 'driverLicenseBack' || kind === 'myLicenseFront' || kind === 'myLicenseBack') return parseDrivingLicence
  if (kind === 'driverIdCard') return parseIdCard
  if (kind === 'carLicense' || kind === 'myCarLicense') return parseCarLicence
  if (kind === 'insurance' || kind === 'insuranceExtra' || kind === 'myInsurance') return parseInsurance
  if (kind === 'otherPlate') return parsePlatePhoto
  return null
}

export function canReadKind(kind) {
  return parserFor(kind) !== null
}

// Returns { changes, filled } for an accident. `filled` = labels of filled fields.
// clear: true empties every field this document fills (used by the "clear" button).
export function autofillAccident(acc, kind, text, { overwrite = false, clear = false } = {}) {
  const parse = parserFor(kind)
  if (!parse) return { changes: {}, filled: [], skipped: [] }
  const r = clear ? {} : parse(text)
  const next = {
    driver: { ...acc.driver },
    car: { ...acc.car },
    insurance: { ...acc.insurance }
  }
  const autoFilled = { ...(acc.autoFilled || {}) }
  const filled = []
  const skipped = [] // found in the scan, but the field already has something else
  const put = (section, field, value) => {
    if (clear) {
      delete autoFilled[`${section}.${field}`]
      if (next[section][field]) {
        next[section][field] = ''
        filled.push(FIELD_LABELS[`${section}.${field}`])
      }
      return
    }
    if (!value) return
    const label = FIELD_LABELS[`${section}.${field}`]
    if (next[section][field] && !overwrite) {
      if (next[section][field] !== value) skipped.push(`${label}: ${value}`)
      return
    }
    if (next[section][field] === value) return
    next[section][field] = value
    autoFilled[`${section}.${field}`] = true
    filled.push(FIELD_LABELS[`${section}.${field}`])
  }

  if (parse === parseDrivingLicence || parse === parseIdCard) {
    put('driver', 'name', r.name)
    put('driver', 'nameEn', r.nameEn)
    put('driver', 'idNumber', r.idNumber)
    put('driver', 'license', r.license)
    put('driver', 'address', r.address)
  }
  if (parse === parseCarLicence) {
    put('car', 'plate', r.plate)
    put('car', 'make', r.make)
    put('car', 'model', r.model)
    put('car', 'color', r.color)
    // Is the driver also the owner? Compare ID numbers when both are known.
    const driverId = next.driver.idNumber
    if (r.ownerId && driverId) {
      if (r.ownerId === driverId.padStart(9, '0')) {
        if (!next.car.driverIsOwner) next.car.driverIsOwner = 'yes'
      } else {
        if (!next.car.driverIsOwner) next.car.driverIsOwner = 'no'
      }
    }
    if (next.car.driverIsOwner === 'no' || clear) {
      put('car', 'ownerName', r.ownerName)
      put('car', 'ownerId', r.ownerId)
    }
  }
  if (parse === parseInsurance) {
    put('insurance', 'company', r.company)
    put('insurance', 'policy', r.policy)
    if (!clear) put('car', 'plate', r.plate)
  }
  if (parse === parsePlatePhoto) put('car', 'plate', r.plate)

  return { changes: { ...next, autoFilled }, filled, skipped }
}

const PROFILE_LABELS = {
  name: 'שם בעברית', nameEn: 'שם באנגלית', idNumber: 'תעודת זהות', license: 'מספר רישיון',
  plate: 'מספר הרכב', makeModel: 'סוג ודגם', color: 'צבע',
  insuranceCompany: 'חברת הביטוח', policy: 'מספר הפוליסה'
}

// Same idea for "My details".
export function autofillProfile(profile, kind, text, { overwrite = false, clear = false } = {}) {
  const parse = parserFor(kind)
  if (!parse) return { changes: {}, filled: [], skipped: [] }
  const r = clear ? {} : parse(text)
  const changes = {}
  const autoFilled = { ...(profile.autoFilled || {}) }
  const filled = []
  const skipped = [] // found in the scan, but the field already has something else
  const put = (field, value) => {
    if (clear) {
      delete autoFilled[field]
      if (profile[field]) {
        changes[field] = ''
        filled.push(PROFILE_LABELS[field])
      }
      return
    }
    if (!value) return
    if (profile[field] && !overwrite) {
      if (profile[field] !== value) skipped.push(`${PROFILE_LABELS[field]}: ${value}`)
      return
    }
    if (profile[field] === value) return
    changes[field] = value
    autoFilled[field] = true
    filled.push(PROFILE_LABELS[field])
  }
  if (parse === parseDrivingLicence) {
    put('name', r.name)
    put('nameEn', r.nameEn)
    put('idNumber', r.idNumber)
    put('license', r.license)
  }
  if (parse === parseCarLicence) {
    put('plate', r.plate)
    put('makeModel', [r.make, r.model].filter(Boolean).join(' '))
    put('color', r.color)
  }
  if (parse === parseInsurance) {
    put('insuranceCompany', r.company)
    put('policy', r.policy)
    if (!clear) put('plate', r.plate)
  }
  return { changes: { ...changes, autoFilled }, filled, skipped }
}
