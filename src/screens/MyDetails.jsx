import { t } from '../lib/i18n.js'
import { Eye, MessageCircle, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, HelpBox, MenuButton, Screen, ScreenTitle } from '../components/ui.jsx'
import { SavedNote, TextField } from '../components/fields.jsx'
import { getProfile, saveProfile } from '../lib/db.js'
import { INSURANCE_COMPANIES, isValidIsraeliId } from '../lib/format.js'
import DocScanner from '../components/DocScanner.jsx'
import { MY_OWNER, usePhotos, usePhotoUrls } from '../lib/photos.js'
import { useScanReader } from '../lib/useScanReader.js'
import { autofillProfile } from '../lib/autofill.js'
import { myDetailsText, shareText } from '../lib/report.js'

const MY_DOCS = [
  ['myLicenseFront', t('הרישיון שלי, צד קדמי')],
  ['myLicenseBack', t('הרישיון שלי, צד אחורי')],
  ['myCarLicense', t('רישיון הרכב שלי')],
  ['myInsurance', t('תעודת הביטוח שלי')]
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
  ['name', t('שם')],
  ['nameEn', t('שם באנגלית')],
  ['phone', t('טלפון')],
  ['idNumber', t('תעודת זהות')],
  ['license', t('רישיון נהיגה')],
  ['plate', t('מספר הרכב')],
  ['makeModel', t('הרכב')],
  ['color', t('צבע')],
  ['insuranceCompany', t('חברת ביטוח')],
  ['policy', t('מספר פוליסה')],
  ['agentName', t('סוכן ביטוח')],
  ['agentPhone', t('טלפון הסוכן')]
]

export function MyDetails() {
  const [p, update, merge, getP] = useProfile()
  const photos = usePhotos(MY_OWNER)
  const { ocr, onScan, onReplace, onClear } = useScanReader({ get: getP, apply: merge, autofill: autofillProfile })
  if (!p) return <Screen><p className="loading">{t('רגע...')}</p></Screen>

  const idWarning = p.idNumber && !isValidIsraeliId(p.idNumber) ? t('כדאי לבדוק שוב את המספר') : null
  const auto = (field) => !!p.autoFilled?.[field]

  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('הפרטים שלי')} explain={t('ממלאים פעם אחת, בזמן רגוע. ביום של תאונה רק מראים לנהג השני.')} />
      <HelpBox text={t('הכי קל לצלם את המסמכים, והפרטים יתמלאו לבד. אפשר גם לבקש מבן משפחה למלא את המסך הזה.')} />

      <MenuButton icon={Eye} label={t('להראות לנהג השני')} hint={t('מסך גדול וברור עם הפרטים')} onClick={() => navigate('/my-details/show')} />

      <section className="form">
        <p className="sub-form-title">{t('1. מצלמים את המסמכים, והפרטים יתמלאו לבד')}</p>
        {MY_DOCS.map(([kind, label]) => (
          <DocScanner key={kind} owner={MY_OWNER} kind={kind} label={label} photos={photos} onSaved={onScan} onReplace={onReplace} onClear={onClear} ocrStatus={ocr[kind]} />
        ))}

        <p className="sub-form-title">{t('2. בודקים ומשלימים')}</p>
        <TextField label={t('שם מלא בעברית')} value={p.name} onChange={update('name')} auto={auto('name')} />
        <TextField label={t('שם מלא באנגלית')} dir="ltr" value={p.nameEn || ''} onChange={update('nameEn')} auto={auto('nameEn')} />
        <TextField label={t('טלפון')} type="tel" inputMode="tel" value={p.phone} onChange={update('phone')} />
        <TextField label={t('מספר תעודת זהות')} inputMode="numeric" value={p.idNumber} onChange={update('idNumber')} warning={idWarning} auto={auto('idNumber')} />
        <TextField label={t('מספר רישיון נהיגה')} inputMode="numeric" value={p.license} onChange={update('license')} auto={auto('license')} />

        <p className="sub-form-title">{t('הרכב שלי')}</p>
        <TextField label={t('מספר הרכב')} inputMode="numeric" value={p.plate} onChange={update('plate')} auto={auto('plate')} />
        <TextField label={t('סוג ודגם')} value={p.makeModel} onChange={update('makeModel')} placeholder={t('לדוגמה: מאזדה 3')} auto={auto('makeModel')} />
        <TextField label={t('צבע')} value={p.color} onChange={update('color')} auto={auto('color')} />

        <p className="sub-form-title">{t('הביטוח שלי')}</p>
        <TextField label={t('חברת הביטוח')} value={p.insuranceCompany} onChange={update('insuranceCompany')} list="my-insurance-companies" auto={auto('insuranceCompany')} />
        <datalist id="my-insurance-companies">
          {INSURANCE_COMPANIES.map((c) => <option key={c} value={c} />)}
        </datalist>
        <TextField label={t('מספר הפוליסה')} inputMode="numeric" value={p.policy} onChange={update('policy')} auto={auto('policy')} />
        <TextField label={t('שם הסוכן')} value={p.agentName} onChange={update('agentName')} />
        <TextField label={t('טלפון של הסוכן')} type="tel" inputMode="tel" value={p.agentPhone} onChange={update('agentPhone')} />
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
  if (!p) return <Screen><p className="loading">{t('רגע...')}</p></Screen>
  const filled = SHOW_FIELDS.filter(([key]) => p[key])

  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('הפרטים שלי')} explain={t('אפשר לצלם את המסך הזה.')} />
      {filled.length === 0 ? (
        <p className="empty-note">{t('עוד לא מילאנו את הפרטים. ללחוץ "חזור" כדי למלא.')}</p>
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
            <MessageCircle className="inline-icon" aria-hidden="true" /> {t('לשלוח את הפרטים שלי לנהג השני')}
          </button>
          <p className="field-hint">{t('נפתח וואטסאפ. בוחרים את הנהג השני (או מקלידים את המספר שלו).')}</p>
          {p.familyPhone && (
            <button type="button" className="big-action secondary" onClick={() => shareText(myDetailsText(p), p.familyPhone)}>
              <Users className="inline-icon" aria-hidden="true" /> {t('לשלוח ל{0}', [p.familyName || t('איש הקשר')])}
            </button>
          )}
        </div>
      )}
      <MyScans photos={photos} />
      <BottomBar onBack={() => navigate('/my-details')} />
    </Screen>
  )
}
