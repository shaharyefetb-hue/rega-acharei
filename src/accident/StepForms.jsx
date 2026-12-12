import { TextField, YesNo } from '../components/fields.jsx'
import { INSURANCE_COMPANIES, isValidIsraeliId } from '../lib/format.js'

// One small form per step. `acc` is the accident, `set(changes)` merges
// top-level changes and `setIn(section, field, value)` changes one nested field.

function idWarning(value) {
  if (!value) return null
  return isValidIsraeliId(value) ? null : 'כדאי לבדוק שוב את המספר – נראה שחסרה או שגויה ספרה'
}

export function WhenWhereStep({ acc, set }) {
  return (
    <section className="form">
      <TextField label="מתי זה קרה?" type="datetime-local" value={acc.when} onChange={(v) => set({ when: v })} hint="נרשם לבד. אפשר לשנות אם צריך." />
      <TextField label="איפה זה קרה?" value={acc.place} onChange={(v) => set({ place: v })} placeholder="לדוגמה: רחוב הרצל 10, חולון" hint="בהמשך המקום יירשם לבד לפי ה-GPS." />
      <TextField label="עוד משהו על המקום (לא חובה)" value={acc.placeNotes} onChange={(v) => set({ placeNotes: v })} placeholder="לדוגמה: בכניסה לחניון, ליד הרמזור" />
    </section>
  )
}

export function OtherDriverStep({ acc, setIn }) {
  const d = acc.driver
  const up = (field) => (v) => setIn('driver', field, v)
  return (
    <section className="form">
      <TextField label="שם מלא" value={d.name} onChange={up('name')} />
      <TextField label="טלפון" type="tel" inputMode="tel" value={d.phone} onChange={up('phone')} />
      <TextField label="מספר תעודת זהות" inputMode="numeric" value={d.idNumber} onChange={up('idNumber')} warning={idWarning(d.idNumber)} />
      <TextField label="מספר רישיון נהיגה" inputMode="numeric" value={d.license} onChange={up('license')} />
      <TextField label="כתובת" value={d.address} onChange={up('address')} />
    </section>
  )
}

export function OtherCarStep({ acc, setIn }) {
  const c = acc.car
  const up = (field) => (v) => setIn('car', field, v)
  return (
    <section className="form">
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

export function InsuranceStep({ acc, setIn }) {
  const i = acc.insurance
  const up = (field) => (v) => setIn('insurance', field, v)
  return (
    <section className="form">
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
