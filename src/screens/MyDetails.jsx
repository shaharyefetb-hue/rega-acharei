import { useEffect, useRef, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, HelpBox, MenuButton, Screen, ScreenTitle } from '../components/ui.jsx'
import { SavedNote, TextField } from '../components/fields.jsx'
import { getProfile, saveProfile } from '../lib/db.js'
import { INSURANCE_COMPANIES, isValidIsraeliId } from '../lib/format.js'
import DocScanner from '../components/DocScanner.jsx'
import { MY_OWNER, usePhotos, usePhotoUrls } from '../lib/photos.js'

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
  const update = (field) => (value) => {
    const next = { ...ref.current, [field]: value }
    ref.current = next
    setProfile(next)
    saveProfile(next)
  }
  return [profile, update]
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
  const [p, update] = useProfile()
  const photos = usePhotos(MY_OWNER)
  if (!p) return <Screen><p className="loading">רגע...</p></Screen>

  const idWarning = p.idNumber && !isValidIsraeliId(p.idNumber) ? 'כדאי לבדוק שוב את המספר' : null

  return (
    <Screen withBottomBar>
      <ScreenTitle title="הפרטים שלי" explain="ממלאים פעם אחת, בזמן רגוע. ביום של תאונה רק מראים לנהג השני." />
      <HelpBox text='אפשר לבקש מבן משפחה למלא את המסך הזה. אחרי שממלאים, הכפתור "להראות לנהג השני" מציג את כל הפרטים בגדול.' />

      <MenuButton icon="👀" label="להראות לנהג השני" hint="מסך גדול וברור עם הפרטים" onClick={() => navigate('/my-details/show')} />

      <section className="form">
        <p className="sub-form-title">עליי</p>
        <TextField label="שם מלא" value={p.name} onChange={update('name')} />
        <TextField label="טלפון" type="tel" inputMode="tel" value={p.phone} onChange={update('phone')} />
        <TextField label="מספר תעודת זהות" inputMode="numeric" value={p.idNumber} onChange={update('idNumber')} warning={idWarning} />
        <TextField label="מספר רישיון נהיגה" inputMode="numeric" value={p.license} onChange={update('license')} />

        <p className="sub-form-title">הרכב שלי</p>
        <TextField label="מספר הרכב" inputMode="numeric" value={p.plate} onChange={update('plate')} />
        <TextField label="סוג ודגם" value={p.makeModel} onChange={update('makeModel')} placeholder="לדוגמה: מאזדה 3" />
        <TextField label="צבע" value={p.color} onChange={update('color')} />

        <p className="sub-form-title">הביטוח שלי</p>
        <TextField label="חברת הביטוח" value={p.insuranceCompany} onChange={update('insuranceCompany')} list="my-insurance-companies" />
        <datalist id="my-insurance-companies">
          {INSURANCE_COMPANIES.map((c) => <option key={c} value={c} />)}
        </datalist>
        <TextField label="מספר הפוליסה" inputMode="numeric" value={p.policy} onChange={update('policy')} />
        <TextField label="שם הסוכן" value={p.agentName} onChange={update('agentName')} />
        <TextField label="טלפון של הסוכן" type="tel" inputMode="tel" value={p.agentPhone} onChange={update('agentPhone')} />

        <p className="sub-form-title">צילומים של המסמכים שלי</p>
        {MY_DOCS.map(([kind, label]) => (
          <DocScanner key={kind} owner={MY_OWNER} kind={kind} label={label} photos={photos} />
        ))}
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
      <MyScans photos={photos} />
      <BottomBar onBack={() => navigate('/my-details')} />
    </Screen>
  )
}
