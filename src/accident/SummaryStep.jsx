import { useState } from 'react'
import { formatDateTime } from '../lib/format.js'

// Which important details are still missing, per step. Never blocks finishing.
export function missingBySection(acc) {
  const sections = [
    { step: 1, title: 'בטיחות', missing: acc.injured ? [] : ['האם מישהו נפגע'] },
    { step: 2, title: 'מתי ואיפה', missing: [!acc.when && 'מתי', !acc.place && 'איפה'].filter(Boolean) },
    {
      step: 3,
      title: 'הנהג השני',
      missing: [!acc.driver.name && 'שם', !acc.driver.phone && 'טלפון', !acc.driver.idNumber && 'תעודת זהות'].filter(Boolean)
    },
    { step: 4, title: 'הרכב השני', missing: [!acc.car.plate && 'מספר הרכב'].filter(Boolean) },
    {
      step: 5,
      title: 'הביטוח של הנהג השני',
      missing: [!acc.insurance.company && 'חברת הביטוח', !acc.insurance.policy && 'מספר הפוליסה'].filter(Boolean)
    },
    { step: 8, title: 'מה קרה', missing: acc.description ? [] : ['תיאור התאונה'] }
  ]
  return sections
}

function Row({ label, value }) {
  if (!value) return null
  return (
    <div className="detail-row">
      <span className="detail-label">{label}:</span> <span className="detail-value">{value}</span>
    </div>
  )
}

export default function SummaryStep({ acc, goToStep, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const sections = missingBySection(acc)
  const missingCount = sections.reduce((n, s) => n + s.missing.length, 0)

  return (
    <section className="summary">
      {missingCount === 0 ? (
        <p className="summary-ok">
          <span aria-hidden="true">✅</span> כל הפרטים החשובים נאספו!
        </p>
      ) : (
        <div className="missing-list">
          <p className="missing-title">עוד חסר (אפשר להשלים גם אחר כך):</p>
          {sections
            .filter((s) => s.missing.length > 0)
            .map((s) => (
              <button type="button" key={s.step} className="missing-item" onClick={() => goToStep(s.step)}>
                <span className="missing-text">
                  <strong>{s.title}:</strong> {s.missing.join(', ')}
                </span>
                <span className="missing-action">להשלים ←</span>
              </button>
            ))}
        </div>
      )}

      <div className="details-card">
        <p className="details-title">מה נאסף עד עכשיו</p>
        <Row label="מתי" value={formatDateTime(acc.when)} />
        <Row label="איפה" value={[acc.place, acc.placeNotes].filter(Boolean).join(' – ')} />
        <Row label="פצועים" value={acc.injured === 'yes' ? 'כן' : acc.injured === 'no' ? 'לא' : ''} />
        <Row label="הנהג השני" value={acc.driver.name} />
        <Row label="טלפון" value={acc.driver.phone} />
        <Row label="תעודת זהות" value={acc.driver.idNumber} />
        <Row label="רישיון נהיגה" value={acc.driver.license} />
        <Row label="מספר הרכב" value={acc.car.plate} />
        <Row label="הרכב" value={[acc.car.make, acc.car.model, acc.car.color].filter(Boolean).join(' ')} />
        <Row label="בעל הרכב" value={acc.car.driverIsOwner === 'no' ? [acc.car.ownerName, acc.car.ownerPhone].filter(Boolean).join(', ') : ''} />
        <Row label="ביטוח" value={[acc.insurance.company, acc.insurance.policy && `פוליסה ${acc.insurance.policy}`].filter(Boolean).join(', ')} />
        <Row label="עדים" value={acc.witnesses.filter((w) => w.name || w.phone).map((w) => [w.name, w.phone].filter(Boolean).join(' ')).join(' · ')} />
        <Row label="מה קרה" value={acc.description} />
      </div>

      <p className="coming-note">בשלב הבא יתווסף כאן כפתור לשליחת דוח מסודר בוואטסאפ.</p>

      <div className="delete-area">
        {!confirmDelete ? (
          <button type="button" className="text-button danger" onClick={() => setConfirmDelete(true)}>
            <span aria-hidden="true">🗑️</span> למחוק את התאונה הזאת
          </button>
        ) : (
          <div className="confirm-box">
            <p>בטוח? אחרי מחיקה אי אפשר להחזיר את הפרטים.</p>
            <div className="yes-no">
              <button type="button" className="choice selected danger" onClick={onDelete}>כן, למחוק</button>
              <button type="button" className="choice" onClick={() => setConfirmDelete(false)}>לא</button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
