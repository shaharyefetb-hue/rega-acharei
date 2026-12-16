import { Car, CarFront, ImagePlus, LocateFixed, MapIcon, MapPin, RectangleHorizontal, TrafficCone, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import SpecialCases from '../components/SpecialCases.jsx'
import { TextField, YesNo } from '../components/fields.jsx'
import DocScanner from '../components/DocScanner.jsx'
import PhotoShot from '../components/PhotoShot.jsx'
import LocationMap from '../components/LocationMap.jsx'
import VoiceNote from '../components/VoiceNote.jsx'
import { INSURANCE_COMPANIES, isValidIsraeliId } from '../lib/format.js'
import { getPosition, mapLink, reverseGeocode } from '../lib/location.js'

// The guided photo list for step 6 (the other car's plate is also asked for in step 4).
export const SHOTS = [
  { kind: 'myDamage', icon: Car, label: 'הנזק ברכב שלנו', hint: 'מקרוב, ועוד תמונה מרחוק' },
  { kind: 'otherDamage', icon: CarFront, label: 'הנזק ברכב השני', hint: 'מקרוב, ועוד תמונה מרחוק' },
  { kind: 'otherPlate', icon: RectangleHorizontal, label: 'לוחית הרישוי של הרכב השני', hint: 'שיהיה אפשר לקרוא את המספר' },
  { kind: 'myPlate', icon: RectangleHorizontal, label: 'לוחית הרישוי של הרכב שלנו' },
  { kind: 'scene', icon: MapIcon, label: 'המקום כולו', hint: 'מכמה כיוונים, שיראו איפה עומדים הרכבים' },
  { kind: 'signs', icon: TrafficCone, label: 'תמרורים ורמזורים', hint: 'אם יש בסביבה' },
  { kind: 'road', icon: TriangleAlert, label: 'סימנים על הכביש', hint: 'סימני בלימה, שברים (אם יש)' },
  { kind: 'more', icon: ImagePlus, label: 'עוד תמונות', hint: 'כל דבר אחר שנראה חשוב' }
]

// One small form per step. `acc` is the accident, `set(changes)` merges
// top-level changes and `setIn(section, field, value)` changes one nested field.

function idWarning(value) {
  if (!value) return null
  return isValidIsraeliId(value) ? null : 'כדאי לבדוק שוב את המספר – נראה שחסרה או שגויה ספרה'
}

// The accident location is pinned by GPS – not typed. The street address is
// worked out from the pin (when there is internet). Typing an address is only
// a fallback for when the phone cannot get a GPS position at all.
function LocationBox({ acc, set, getAcc }) {
  const [status, setStatus] = useState(acc.coords ? 'ok' : 'locating')
  const [online, setOnline] = useState(navigator.onLine)

  // Address always follows the pin, so it is recalculated whenever the pin moves.
  const fillAddress = async (coords) => {
    if (!navigator.onLine) return
    try {
      const address = await reverseGeocode(coords)
      const current = getAcc().coords
      if (address && current && current.lat === coords.lat && current.lng === coords.lng) {
        set({ place: address, placeFromGps: true })
      }
    } catch {
      // No address – the GPS position is saved anyway.
    }
  }

  const locate = async () => {
    setStatus('locating')
    try {
      const coords = await getPosition()
      set({ coords, place: '', placeFromGps: true })
      setStatus('ok')
      fillAddress(coords)
    } catch {
      setStatus('error')
    }
  }

  const movePin = ({ lat, lng }) => {
    const coords = { ...getAcc().coords, lat, lng, movedByHand: true, at: Date.now() }
    set({ coords, place: '', placeFromGps: true })
    fillAddress(coords)
  }

  useEffect(() => {
    if (!acc.coords) locate()
    else if (!acc.place) fillAddress(acc.coords)
    const onOnline = () => {
      setOnline(true)
      const a = getAcc()
      if (a.coords && !a.place) fillAddress(a.coords)
    }
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  return (
    <div className={`location-box ${status}`}>
      {status === 'locating' && (
        <p><MapPin className="inline-icon" aria-hidden="true" /> מחפשים איפה אנחנו... (אם הטלפון שואל – ללחוץ "אישור")</p>
      )}

      {status === 'ok' && acc.coords && (
        <>
          <p className="location-title"><MapPin className="inline-icon" aria-hidden="true" /> מקום התאונה</p>
          <p className="location-address">
            {acc.place || (online ? 'מחפשים את הכתובת...' : 'אין אינטרנט – הכתובת תושלם לבד כשיחזור החיבור')}
          </p>
          {online ? (
            <>
              <LocationMap coords={acc.coords} onMove={movePin} />
              <p className="field-hint">הסיכה הונחה לפי המיקום של הטלפון (בערך, עד {acc.coords.accuracy} מטר). אם היא לא במקום – אפשר לגרור אותה.</p>
            </>
          ) : (
            <p className="field-hint">המיקום נשמר. המפה תופיע כשיהיה אינטרנט.</p>
          )}
          <div className="small-actions">
            <button type="button" className="text-button" onClick={locate}><LocateFixed className="inline-icon" aria-hidden="true" /> לחפש שוב איפה אנחנו</button>
            <a className="text-button" href={mapLink(acc.coords)} target="_blank" rel="noreferrer">לפתוח במפות</a>
          </div>
        </>
      )}

      {status === 'error' && (
        <>
          <p>לא הצלחנו למצוא איפה אנחנו.</p>
          <p className="field-hint">כדאי לבדוק שה"מיקום" בהגדרות הטלפון דלוק, ולנסות שוב.</p>
          <button type="button" className="big-action secondary" onClick={locate}><LocateFixed className="inline-icon" aria-hidden="true" /> לנסות שוב</button>
          <TextField
            label="אם עדיין לא עובד – לכתוב כתובת"
            value={acc.placeFromGps ? '' : acc.place}
            onChange={(v) => set({ place: v, placeFromGps: false })}
            placeholder="לדוגמה: רחוב הרצל 10, חולון"
          />
        </>
      )}
    </div>
  )
}

export function WhenWhereStep({ acc, set, getAcc }) {
  return (
    <section className="form">
      <TextField label="מתי זה קרה?" type="datetime-local" value={acc.when} onChange={(v) => set({ when: v })} hint="נרשם לבד. אפשר לשנות אם צריך." />
      <LocationBox acc={acc} set={set} getAcc={getAcc} />
      <TextField label="עוד משהו על המקום (לא חובה)" value={acc.placeNotes} onChange={(v) => set({ placeNotes: v })} placeholder="לדוגמה: בכניסה לחניון, ליד הרמזור" />
    </section>
  )
}

export function OtherDriverStep({ acc, setIn, owner, photos, onScan, onReplace, onClear, ocr }) {
  const d = acc.driver
  const up = (field) => (v) => setIn('driver', field, v)
  const auto = (field) => !!acc.autoFilled?.[`driver.${field}`]
  const scan = (kind, label) => (
    <DocScanner owner={owner} kind={kind} label={label} photos={photos} onSaved={onScan} onReplace={onReplace} onClear={onClear} ocrStatus={ocr?.[kind]} />
  )
  return (
    <section className="form">
      <p className="sub-form-title">קודם מצלמים את הרישיון שלו – הפרטים יתמלאו לבד:</p>
      {scan('driverLicenseFront', 'רישיון נהיגה – צד קדמי')}
      {scan('driverLicenseBack', 'רישיון נהיגה – צד אחורי')}
      {scan('driverIdCard', 'תעודת זהות (אם אין רישיון)')}
      <p className="sub-form-title">הפרטים – לבדוק ולהשלים מה שחסר:</p>
      <TextField label="שם מלא בעברית" value={d.name} onChange={up('name')} auto={auto('name')} />
      <TextField label="שם מלא באנגלית" dir="ltr" value={d.nameEn || ''} onChange={up('nameEn')} auto={auto('nameEn')} hint="כמו שכתוב ברישיון, מתחת לשם בעברית." />
      <TextField label="טלפון" type="tel" inputMode="tel" value={d.phone} onChange={up('phone')} hint="את הטלפון צריך לשאול – הוא לא מופיע ברישיון." />
      <TextField label="מספר תעודת זהות" inputMode="numeric" value={d.idNumber} onChange={up('idNumber')} warning={idWarning(d.idNumber)} auto={auto('idNumber')} />
      <TextField label="מספר רישיון נהיגה" inputMode="numeric" value={d.license} onChange={up('license')} auto={auto('license')} />
      <TextField label="כתובת" value={d.address} onChange={up('address')} auto={auto('address')} />
      <SpecialCases />
    </section>
  )
}

export function OtherCarStep({ acc, setIn, owner, photos, onScan, onReplace, onClear, ocr }) {
  const c = acc.car
  const up = (field) => (v) => setIn('car', field, v)
  const auto = (field) => !!acc.autoFilled?.[`car.${field}`]
  return (
    <section className="form">
      <p className="sub-form-title">מצלמים את רישיון הרכב – הפרטים יתמלאו לבד:</p>
      <DocScanner owner={owner} kind="carLicense" label="רישיון הרכב" photos={photos} onSaved={onScan} onReplace={onReplace} onClear={onClear} ocrStatus={ocr?.carLicense} />
      <PhotoShot owner={owner} kind="otherPlate" icon={RectangleHorizontal} label="לוחית הרישוי של הרכב השני" hint="שיהיה אפשר לקרוא את המספר" photos={photos} onAdded={onScan} onReplace={onReplace} onClear={onClear} ocrStatus={ocr?.otherPlate} />
      <p className="sub-form-title">הפרטים – לבדוק ולהשלים מה שחסר:</p>
      <TextField label="מספר הרכב (לוחית רישוי)" inputMode="numeric" value={c.plate} onChange={up('plate')} placeholder="לדוגמה: 12-345-67" auto={auto('plate')} />
      <TextField label="סוג הרכב" value={c.make} onChange={up('make')} placeholder="לדוגמה: טויוטה" auto={auto('make')} />
      <TextField label="דגם" value={c.model} onChange={up('model')} placeholder="לדוגמה: קורולה" auto={auto('model')} />
      <TextField label="צבע" value={c.color} onChange={up('color')} auto={auto('color')} />
      <YesNo question="האם הנהג הוא גם בעל הרכב?" value={c.driverIsOwner} onChange={up('driverIsOwner')} />
      {c.driverIsOwner === 'no' && (
        <div className="sub-form">
          <p className="sub-form-title">הפרטים של בעל הרכב:</p>
          <TextField label="שם בעל הרכב" value={c.ownerName} onChange={up('ownerName')} auto={auto('ownerName')} />
          <TextField label="טלפון של בעל הרכב" type="tel" inputMode="tel" value={c.ownerPhone} onChange={up('ownerPhone')} />
          <TextField label="תעודת זהות של בעל הרכב" inputMode="numeric" value={c.ownerId} onChange={up('ownerId')} warning={idWarning(c.ownerId)} auto={auto('ownerId')} />
        </div>
      )}
    </section>
  )
}

export function InsuranceStep({ acc, setIn, owner, photos, onScan, onReplace, onClear, ocr }) {
  const i = acc.insurance
  const up = (field) => (v) => setIn('insurance', field, v)
  const auto = (field) => !!acc.autoFilled?.[`insurance.${field}`]
  return (
    <section className="form">
      <p className="sub-form-title">מצלמים את תעודת הביטוח – הפרטים יתמלאו לבד:</p>
      <DocScanner owner={owner} kind="insurance" label="תעודת ביטוח חובה" photos={photos} onSaved={onScan} onReplace={onReplace} onClear={onClear} ocrStatus={ocr?.insurance} />
      <DocScanner owner={owner} kind="insuranceExtra" label="פוליסת מקיף / צד ג' (אם יש)" photos={photos} onSaved={onScan} onReplace={onReplace} onClear={onClear} ocrStatus={ocr?.insuranceExtra} />
      <p className="sub-form-title">הפרטים – לבדוק ולהשלים מה שחסר:</p>
      <TextField label="חברת הביטוח" value={i.company} onChange={up('company')} list="insurance-companies" hint="אפשר להתחיל להקליד ולבחור מהרשימה." auto={auto('company')} />
      <datalist id="insurance-companies">
        {INSURANCE_COMPANIES.map((c) => <option key={c} value={c} />)}
      </datalist>
      <TextField label="מספר הפוליסה" inputMode="numeric" value={i.policy} onChange={up('policy')} auto={auto('policy')} />
      <TextField label="שם הסוכן (לא חובה)" value={i.agentName} onChange={up('agentName')} />
      <TextField label="טלפון של הסוכן (לא חובה)" type="tel" inputMode="tel" value={i.agentPhone} onChange={up('agentPhone')} />
    </section>
  )
}

export function PhotosStep({ owner, photos, onScan, onReplace, onClear, ocr }) {
  const doneCount = SHOTS.filter((s) => photos.some((p) => p.kind === s.kind)).length
  return (
    <section className="form">
      <p className="photos-progress">צולמו {doneCount} מתוך {SHOTS.length}</p>
      {SHOTS.map((s) => (
        <PhotoShot key={s.kind} owner={owner} photos={photos} {...s} onAdded={onScan} onReplace={onReplace} onClear={onClear} ocrStatus={ocr?.[s.kind]} />
      ))}
    </section>
  )
}

export function WitnessesStep({ acc, set, voice }) {
  const list = acc.witnesses
  const update = (index, field, value) =>
    set({ witnesses: list.map((w, i) => (i === index ? { ...w, [field]: value } : w)) })
  const add = () => set({ witnesses: [...list, { id: Date.now(), name: '', phone: '' }] })
  const remove = (index) => set({ witnesses: list.filter((_, i) => i !== index) })

  return (
    <section className="form">
      {list.length === 0 && <p className="empty-note">עוד לא נוספו עדים.</p>}
      {list.map((w, index) => (
        <div className="sub-form" key={w.id || index}>
          <p className="sub-form-title">עד מספר {index + 1}</p>
          <TextField label="שם" value={w.name} onChange={(v) => update(index, 'name', v)} />
          <TextField label="טלפון" type="tel" inputMode="tel" value={w.phone} onChange={(v) => update(index, 'phone', v)} />
          <VoiceNote owner={voice} kind={`witness:${w.id || index}`} label="להקליט מה העד אומר (לא חובה)" />
          <button type="button" className="text-button danger" onClick={() => remove(index)}>
            <span aria-hidden="true">✕</span> להסיר את העד הזה
          </button>
        </div>
      ))}
      <button type="button" className="add-button" onClick={add}>
        <span aria-hidden="true">＋</span> {list.length === 0 ? 'להוסיף עד' : 'להוסיף עוד עד'}
      </button>
    </section>
  )
}

export function DescriptionStep({ acc, set, voice }) {
  return (
    <section className="form">
      <p className="sub-form-title">הכי קל – לספר בקול:</p>
      <VoiceNote owner={voice} kind="description" label="ללחוץ ולספר מה קרה" />
      <TextField
        label="או לכתוב מה קרה"
        multiline
        value={acc.description}
        onChange={(v) => set({ description: v })}
        placeholder="לדוגמה: עמדתי ברמזור אדום, והרכב השני נכנס בי מאחור."
        hint="אפשר גם וגם. ההקלטה נשמרת בטלפון בלבד."
      />
      <VoiceNote owner={voice} kind="otherSaid" label="להקליט מה הנהג השני אמר (לא חובה)" />
      <TextField
        label="מה הנהג השני אמר? (לא חובה)"
        multiline
        value={acc.otherSaid}
        onChange={(v) => set({ otherSaid: v })}
        placeholder='לדוגמה: "סליחה, לא שמתי לב"'
      />
    </section>
  )
}
