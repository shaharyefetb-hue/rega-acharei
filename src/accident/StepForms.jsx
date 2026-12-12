import { useEffect, useState } from 'react'
import { TextField, YesNo } from '../components/fields.jsx'
import DocScanner from '../components/DocScanner.jsx'
import PhotoShot from '../components/PhotoShot.jsx'
import { INSURANCE_COMPANIES, isValidIsraeliId } from '../lib/format.js'
import { getPosition, mapLink, reverseGeocode } from '../lib/location.js'

// The guided photo list for step 6 (the other car's plate is also asked for in step 4).
export const SHOTS = [
  { kind: 'myDamage', icon: '🚗', label: 'הנזק ברכב שלנו', hint: 'מקרוב, ועוד תמונה מרחוק' },
  { kind: 'otherDamage', icon: '🚙', label: 'הנזק ברכב השני', hint: 'מקרוב, ועוד תמונה מרחוק' },
  { kind: 'otherPlate', icon: '🔢', label: 'לוחית הרישוי של הרכב השני', hint: 'שיהיה אפשר לקרוא את המספר' },
  { kind: 'myPlate', icon: '🔢', label: 'לוחית הרישוי של הרכב שלנו' },
  { kind: 'scene', icon: '🛣️', label: 'המקום כולו', hint: 'מכמה כיוונים, שיראו איפה עומדים הרכבים' },
  { kind: 'signs', icon: '🚦', label: 'תמרורים ורמזורים', hint: 'אם יש בסביבה' },
  { kind: 'road', icon: '⚠️', label: 'סימנים על הכביש', hint: 'סימני בלימה, שברים (אם יש)' },
  { kind: 'more', icon: '➕', label: 'עוד תמונות', hint: 'כל דבר אחר שנראה חשוב' }
]

// One small form per step. `acc` is the accident, `set(changes)` merges
// top-level changes and `setIn(section, field, value)` changes one nested field.

function idWarning(value) {
  if (!value) return null
  return isValidIsraeliId(value) ? null : 'כדאי לבדוק שוב את המספר – נראה שחסרה או שגויה ספרה'
}

// Finds the GPS position by itself when the step opens, and fills in the
// street address when there is internet (it can always be edited by hand).
function LocationBox({ acc, set, getAcc }) {
  const [status, setStatus] = useState(acc.coords ? 'ok' : 'locating')

  const fillAddress = async (coords) => {
    if (!navigator.onLine || getAcc().place) return
    try {
      const address = await reverseGeocode(coords)
      if (address && !getAcc().place) set({ place: address })
    } catch {
      // No address – the coordinates are saved anyway.
    }
  }

  const locate = async () => {
    setStatus('locating')
    try {
      const coords = await getPosition()
      set({ coords })
      setStatus('ok')
      fillAddress(coords)
    } catch {
      setStatus('error')
    }
  }

  useEffect(() => {
    if (!acc.coords) locate()
    else fillAddress(acc.coords)
    const onOnline = () => getAcc().coords && fillAddress(getAcc().coords)
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])

  return (
    <div className={`location-box ${status}`}>
      {status === 'locating' && <p><span aria-hidden="true">📍</span> מחפשים את המיקום...</p>}
      {status === 'ok' && acc.coords && (
        <>
          <p><span aria-hidden="true">✅</span> המיקום נרשם (בדיוק של כ-{acc.coords.accuracy} מטר)</p>
          <a href={mapLink(acc.coords)} target="_blank" rel="noreferrer">לראות במפה</a>
          {!acc.place && !navigator.onLine && <p className="field-hint">אין אינטרנט – הכתובת תושלם לבד כשיחזור החיבור.</p>}
        </>
      )}
      {status === 'error' && (
        <>
          <p>לא הצלחנו למצוא את המיקום. אפשר לכתוב את הכתובת למטה.</p>
          <button type="button" className="text-button" onClick={locate}>לנסות שוב</button>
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
      <TextField label="איפה זה קרה?" value={acc.place} onChange={(v) => set({ place: v })} placeholder="לדוגמה: רחוב הרצל 10, חולון" hint="נכתב לבד כשיש אינטרנט. אפשר לתקן." />
      <TextField label="עוד משהו על המקום (לא חובה)" value={acc.placeNotes} onChange={(v) => set({ placeNotes: v })} placeholder="לדוגמה: בכניסה לחניון, ליד הרמזור" />
    </section>
  )
}

export function OtherDriverStep({ acc, setIn, owner, photos }) {
  const d = acc.driver
  const up = (field) => (v) => setIn('driver', field, v)
  return (
    <section className="form">
      <p className="sub-form-title">קודם מצלמים את הרישיון שלו:</p>
      <DocScanner owner={owner} kind="driverLicenseFront" label="רישיון נהיגה – צד קדמי" photos={photos} />
      <DocScanner owner={owner} kind="driverLicenseBack" label="רישיון נהיגה – צד אחורי" photos={photos} />
      <p className="sub-form-title">ואז הפרטים (אפשר גם אחר כך):</p>
      <TextField label="שם מלא" value={d.name} onChange={up('name')} />
      <TextField label="טלפון" type="tel" inputMode="tel" value={d.phone} onChange={up('phone')} />
      <TextField label="מספר תעודת זהות" inputMode="numeric" value={d.idNumber} onChange={up('idNumber')} warning={idWarning(d.idNumber)} />
      <TextField label="מספר רישיון נהיגה" inputMode="numeric" value={d.license} onChange={up('license')} />
      <TextField label="כתובת" value={d.address} onChange={up('address')} />
    </section>
  )
}

export function OtherCarStep({ acc, setIn, owner, photos }) {
  const c = acc.car
  const up = (field) => (v) => setIn('car', field, v)
  return (
    <section className="form">
      <DocScanner owner={owner} kind="carLicense" label="רישיון הרכב" photos={photos} />
      <PhotoShot owner={owner} kind="otherPlate" icon="🔢" label="לוחית הרישוי של הרכב השני" hint="שיהיה אפשר לקרוא את המספר" photos={photos} />
      <p className="sub-form-title">הפרטים (אפשר גם אחר כך):</p>
      <TextField label="מספר הרכב (לוחית רישוי)" inputMode="numeric" value={c.plate} onChange={up('plate')} placeholder="לדוגמה: 12-345-67" />
      <TextField label="סוג הרכב" value={c.make} onChange={up('make')} placeholder="לדוגמה: טויוטה" />
      <TextField label="דגם" value={c.model} onChange={up('model')} placeholder="לדוגמה: קורולה" />
      <TextField label="צבע" value={c.color} onChange={up('color')} />
      <YesNo question="האם הנהג הוא גם בעל הרכב?" value={c.driverIsOwner} onChange={up('driverIsOwner')} />
      {c.driverIsOwner === 'no' && (
        <div className="sub-form">
          <p className="sub-form-title">הפרטים של בעל הרכב:</p>
          <TextField label="שם בעל הרכב" value={c.ownerName} onChange={up('ownerName')} />
          <TextField label="טלפון של בעל הרכב" type="tel" inputMode="tel" value={c.ownerPhone} onChange={up('ownerPhone')} />
          <TextField label="תעודת זהות של בעל הרכב" inputMode="numeric" value={c.ownerId} onChange={up('ownerId')} warning={idWarning(c.ownerId)} />
        </div>
      )}
    </section>
  )
}

export function InsuranceStep({ acc, setIn, owner, photos }) {
  const i = acc.insurance
  const up = (field) => (v) => setIn('insurance', field, v)
  return (
    <section className="form">
      <DocScanner owner={owner} kind="insurance" label="תעודת ביטוח חובה" photos={photos} />
      <DocScanner owner={owner} kind="insuranceExtra" label="פוליסת מקיף / צד ג' (אם יש)" photos={photos} />
      <p className="sub-form-title">הפרטים (אפשר גם אחר כך):</p>
      <TextField label="חברת הביטוח" value={i.company} onChange={up('company')} list="insurance-companies" hint="אפשר להתחיל להקליד ולבחור מהרשימה." />
      <datalist id="insurance-companies">
        {INSURANCE_COMPANIES.map((c) => <option key={c} value={c} />)}
      </datalist>
      <TextField label="מספר הפוליסה" inputMode="numeric" value={i.policy} onChange={up('policy')} />
      <TextField label="שם הסוכן (לא חובה)" value={i.agentName} onChange={up('agentName')} />
      <TextField label="טלפון של הסוכן (לא חובה)" type="tel" inputMode="tel" value={i.agentPhone} onChange={up('agentPhone')} />
    </section>
  )
}

export function PhotosStep({ owner, photos }) {
  const doneCount = SHOTS.filter((s) => photos.some((p) => p.kind === s.kind)).length
  return (
    <section className="form">
      <p className="photos-progress">צולמו {doneCount} מתוך {SHOTS.length}</p>
      {SHOTS.map((s) => (
        <PhotoShot key={s.kind} owner={owner} photos={photos} {...s} />
      ))}
    </section>
  )
}

export function WitnessesStep({ acc, set }) {
  const list = acc.witnesses
  const update = (index, field, value) =>
    set({ witnesses: list.map((w, i) => (i === index ? { ...w, [field]: value } : w)) })
  const add = () => set({ witnesses: [...list, { name: '', phone: '' }] })
  const remove = (index) => set({ witnesses: list.filter((_, i) => i !== index) })

  return (
    <section className="form">
      {list.length === 0 && <p className="empty-note">עוד לא נוספו עדים.</p>}
      {list.map((w, index) => (
        <div className="sub-form" key={index}>
          <p className="sub-form-title">עד מספר {index + 1}</p>
          <TextField label="שם" value={w.name} onChange={(v) => update(index, 'name', v)} />
          <TextField label="טלפון" type="tel" inputMode="tel" value={w.phone} onChange={(v) => update(index, 'phone', v)} />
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

export function DescriptionStep({ acc, set }) {
  return (
    <section className="form">
      <TextField
        label="מה קרה?"
        multiline
        value={acc.description}
        onChange={(v) => set({ description: v })}
        placeholder="לדוגמה: עמדתי ברמזור אדום, והרכב השני נכנס בי מאחור."
        hint="בהמשך יהיה אפשר גם להקליט בקול."
      />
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
