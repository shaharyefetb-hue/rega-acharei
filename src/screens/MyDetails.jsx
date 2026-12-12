import { useEffect, useRef, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, HelpBox, MenuButton, Screen, ScreenTitle } from '../components/ui.jsx'
import { SavedNote, TextField } from '../components/fields.jsx'
import { getProfile, saveProfile } from '../lib/db.js'
import { INSURANCE_COMPANIES, isValidIsraeliId } from '../lib/format.js'
import DocScanner from '../components/DocScanner.jsx'
import { MY_OWNER, usePhotos, usePhotoUrls } from '../lib/photos.js'
import { readText } from '../lib/ocr.js'
import { autofillProfile } from '../lib/autofill.js'
import { myDetailsText, shareText } from '../lib/report.js'

const MY_DOCS = [
  ['myLicenseFront', 'הרישיון שלי – צד קדמי'],
  ['myLicenseBack', 'הרישיון שלי – צד אחורי'],
  ['myCarLicense', 'רישיון הרכב שלי'],
  ['myInsurance', 'תעודת הביטוח שלי']
]

function useProfile() {
  const [profile, setProfile] = useState(null)
  const ref = useRef(null)
  useEffect(() => {
    getProfile().then((p) => {
      ref.current = p
      setProfile(p)
    })
  }, [])
  const merge = (changes) => {
    const next = { ...ref.current, ...changes }
    ref.current = next
    setProfile(next)
    saveProfile(next)
  }
  // Typing in a field removes its "filled from the scan" mark.
  const update = (field) => (value) => {
    const autoFilled = ref.current.autoFilled?.[field] ? { ...ref.current.autoFilled, [field]: false } : ref.current.autoFilled
    merge({ [field]: value, autoFilled })
  }
  return [profile, update, merge, () => ref.current]
}

// The fields shown to the other driver, in order.
const SHOW_FIELDS = [
  ['name', 'שם'],
  ['phone', 'טלפון'],
  ['idNumber', 'תעודת זהות'],
  ['license', 'רישיון נהיגה'],
  ['plate', 'מספר הרכב'],
  ['makeModel', 'הרכב'],
  ['color', 'צבע'],
  ['insuranceCompany', 'חברת ביטוח'],
  ['policy', 'מספר פוליסה'],
  ['agentName', 'סוכן ביטוח'],
  ['agentPhone', 'טלפון הסוכן']
]

export function MyDetails() {
  const [p, update, merge, getP] = useProfile()
  const photos = usePhotos(MY_OWNER)
  const [ocr, setOcr] = useState({})
  if (!p) return <Screen><p className="loading">רגע...</p></Screen>

  const idWarning = p.idNumber && !isValidIsraeliId(p.idNumber) ? 'כדאי לבדוק שוב את המספר' : null
  const auto = (field) => !!p.autoFilled?.[field]

  // After a scan is saved: read it on the phone and fill empty fields.
  const onScan = async (kind, blob) => {
    setOcr((s) => ({ ...s, [kind]: { state: 'reading' } }))
    try {
      const text = await readText(blob)
      const { changes, filled } = autofillProfile(getP(), kind, text)
      if (filled.length) merge(changes)
      setOcr((s) => ({ ...s, [kind]: filled.length ? { state: 'done', filled } : { state: 'none' } }))
    } catch (err) {
      console.warn('ocr failed', err)
      setOcr((s) => ({ ...s, [kind]: { state: 'none' } }))
    }
  }

  return (
    <Screen withBottomBar>
      <ScreenTitle title="הפרטים שלי" explain="ממלאים פעם אחת, בזמן רגוע. ביום של תאונה רק מראים לנהג השני." />
      <HelpBox text='הכי קל: לצלם את המסמכים – והפרטים יתמלאו לבד. אפשר גם לבקש מבן משפחה למלא את המסך הזה.' />

      <MenuButton icon="👀" label="להראות לנהג השני" hint="מסך גדול וברור עם הפרטים" onClick={() => navigate('/my-details/show')} />

      <section className="form">
        <p className="sub-form-title">1. מצלמים את המסמכים – הפרטים יתמלאו לבד</p>
        {MY_DOCS.map(([kind, label]) => (
          <DocScanner key={kind} owner={MY_OWNER} kind={kind} label={label} photos={photos} onSaved={onScan} ocrStatus={ocr[kind]} />
        ))}

        <p className="sub-form-title">2. בודקים ומשלימים – עליי</p>
        <TextField label="שם מלא" value={p.name} onChange={update('name')} auto={auto('name')} />
        <TextField label="טלפון" type="tel" inputMode="tel" value={p.phone} onChange={update('phone')} />
        <TextField label="מספר תעודת זהות" inputMode="numeric" value={p.idNumber} onChange={update('idNumber')} warning={idWarning} auto={auto('idNumber')} />
        <TextField label="מספר רישיון נהיגה" inputMode="numeric" value={p.license} onChange={update('license')} auto={auto('license')} />

        <p className="sub-form-title">הרכב שלי</p>
        <TextField label="מספר הרכב" inputMode="numeric" value={p.plate} onChange={update('plate')} auto={auto('plate')} />
        <TextField label="סוג ודגם" value={p.makeModel} onChange={update('makeModel')} placeholder="לדוגמה: מאזדה 3" auto={auto('makeModel')} />
        <TextField label="צבע" value={p.color} onChange={update('color')} auto={auto('color')} />

        <p className="sub-form-title">הביטוח שלי</p>
        <TextField label="חברת הביטוח" value={p.insuranceCompany} onChange={update('insuranceCompany')} list="my-insurance-companies" auto={auto('insuranceCompany')} />
        <datalist id="my-insurance-companies">
          {INSURANCE_COMPANIES.map((c) => <option key={c} value={c} />)}
        </datalist>
        <TextField label="מספר הפוליסה" inputMode="numeric" value={p.policy} onChange={update('policy')} auto={auto('policy')} />
        <TextField label="שם הסוכן" value={p.agentName} onChange={update('agentName')} />
        <TextField label="טלפון של הסוכן" type="tel" inputMode="tel" value={p.agentPhone} onChange={update('agentPhone')} />
      </section>

      <SavedNote />
      <BottomBar onBack={() => navigate('/')} />
    </Screen>
  )
}

function MyScans({ photos }) {
  const urls = usePhotoUrls(photos)
  return MY_DOCS.map(([kind, label]) => {
    const photo = photos.find((ph) => ph.kind === kind)
    if (!photo) return null
    return (
      <figure className="show-scan" key={kind}>
        <figcaption>{label}</figcaption>
        <img src={urls[photo.id]} alt={label} />
      </figure>
    )
  })
}

export function ShowMyDetails() {
  const [p] = useProfile()
  const photos = usePhotos(MY_OWNER)
  if (!p) return <Screen><p className="loading">רגע...</p></Screen>
  const filled = SHOW_FIELDS.filter(([key]) => p[key])

  return (
    <Screen withBottomBar>
      <ScreenTitle title="הפרטים שלי" explain="אפשר לצלם את המסך הזה." />
      {filled.length === 0 ? (
        <p className="empty-note">עוד לא מילאנו את הפרטים. ללחוץ "חזור" כדי למלא.</p>
      ) : (
        <div className="show-card">
          {filled.map(([key, label]) => (
            <div className="show-row" key={key}>
              <span className="show-label">{label}</span>
              <span className="show-value">{p[key]}</span>
            </div>
          ))}
        </div>
      )}
      {filled.length > 0 && (
        <div className="share-box">
          <button type="button" className="big-action" onClick={() => shareText(myDetailsText(p))}>
            <span aria-hidden="true">💬</span> לשלוח את הפרטים שלי לנהג השני
          </button>
          <p className="field-hint">נפתח וואטסאפ – בוחרים את הנהג השני (או מקלידים את המספר שלו).</p>
          {p.familyPhone && (
            <button type="button" className="big-action secondary" onClick={() => shareText(myDetailsText(p), p.familyPhone)}>
              <span aria-hidden="true">👪</span> לשלוח ל{p.familyName || 'בן המשפחה'}
            </button>
          )}
        </div>
      )}
      <MyScans photos={photos} />
      <BottomBar onBack={() => navigate('/my-details')} />
    </Screen>
  )
}
