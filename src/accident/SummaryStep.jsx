import { CircleCheck, MapPin, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { formatDateTime } from '../lib/format.js'
import { mapLink } from '../lib/location.js'
import { usePhotoUrls } from '../lib/photos.js'
import ShareBox from '../components/ShareBox.jsx'

// Which important details are still missing, per step. Never blocks finishing.
// A scanned document counts: if the licence is photographed, the typed details can wait.
export function missingBySection(acc, photos = [], voices = []) {
  const has = (kind) => photos.some((p) => p.kind === kind)
  const licence = has('driverLicenseFront') || has('driverIdCard')
  const sections = [
    { step: 1, title: 'בטיחות', missing: acc.injured ? [] : ['האם מישהו נפגע'] },
    { step: 2, title: 'מתי ואיפה', missing: [!acc.when && 'מתי', !acc.place && !acc.coords && 'איפה'].filter(Boolean) },
    {
      step: 3,
      title: 'הנהג השני',
      missing: [
        !licence && 'צילום רישיון נהיגה',
        !acc.driver.phone && 'טלפון',
        !licence && !acc.driver.name && 'שם'
      ].filter(Boolean)
    },
    { step: 4, title: 'הרכב השני', missing: [!acc.car.plate && !has('otherPlate') && !has('carLicense') && 'מספר הרכב או צילום'].filter(Boolean) },
    {
      step: 5,
      title: 'הביטוח של הנהג השני',
      missing: [!has('insurance') && !acc.insurance.policy && 'צילום תעודת הביטוח או מספר הפוליסה'].filter(Boolean)
    },
    { step: 6, title: 'צילומים', missing: [!has('otherDamage') && 'הנזק ברכב השני', !has('myDamage') && 'הנזק ברכב שלנו'].filter(Boolean) },
    { step: 8, title: 'מה קרה', missing: acc.description || voices.some((v) => v.kind === 'description') ? [] : ['תיאור התאונה (בכתב או בקול)'] }
  ]
  return sections
}

function PhotoGrid({ photos }) {
  const urls = usePhotoUrls(photos)
  if (photos.length === 0) return null
  return (
    <div className="details-card">
      <p className="details-title">צילומים וסריקות ({photos.length})</p>
      <div className="thumbs">
        {photos.map((p) => (
          <div className="thumb" key={p.id}>
            <img src={urls[p.id]} alt="" />
          </div>
        ))}
      </div>
    </div>
  )
}

function Row({ label, value }) {
  if (!value) return null
  return (
    <div className="detail-row">
      <span className="detail-label">{label}:</span> <span className="detail-value">{value}</span>
    </div>
  )
}

export default function SummaryStep({ acc, photos, voices = [], goToStep, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const sections = missingBySection(acc, photos, voices)
  const missingCount = sections.reduce((n, s) => n + s.missing.length, 0)

  return (
    <section className="summary">
      {missingCount === 0 ? (
        <p className="summary-ok">
          <CircleCheck className="inline-icon" aria-hidden="true" /> כל הפרטים החשובים נאספו!
        </p>
      ) : (
        <details className="missing-list" open={missingCount <= 3}>
          <summary className="missing-title">
            עוד חסרים {missingCount === 1 ? 'דבר אחד' : `${missingCount} דברים`} – אפשר להשלים גם אחר כך
          </summary>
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
        </details>
      )}

      <div className="details-card">
        <p className="details-title">מה נאסף עד עכשיו</p>
        <Row label="מתי" value={formatDateTime(acc.when)} />
        <Row label="איפה" value={[acc.place || (acc.coords && 'המיקום במפה נשמר'), acc.placeNotes].filter(Boolean).join(' – ')} />
        {acc.coords && (
          <div className="detail-row">
            <a href={mapLink(acc.coords)} target="_blank" rel="noreferrer"><MapPin className="inline-icon" aria-hidden="true" /> לראות את המקום במפה</a>
          </div>
        )}
        <Row label="פצועים" value={acc.injured === 'yes' ? 'כן' : acc.injured === 'no' ? 'לא' : ''} />
        <Row label="הנהג השני" value={acc.driver.name} />
        <Row label="שם באנגלית" value={acc.driver.nameEn} />
        <Row label="טלפון" value={acc.driver.phone} />
        <Row label="תעודת זהות" value={acc.driver.idNumber} />
        <Row label="רישיון נהיגה" value={acc.driver.license} />
        <Row label="מספר הרכב" value={acc.car.plate} />
        <Row label="הרכב" value={[acc.car.make, acc.car.model, acc.car.color].filter(Boolean).join(' ')} />
        <Row label="בעל הרכב" value={acc.car.driverIsOwner === 'no' ? [acc.car.ownerName, acc.car.ownerPhone].filter(Boolean).join(', ') : ''} />
        <Row label="ביטוח" value={[acc.insurance.company, acc.insurance.policy && `פוליסה ${acc.insurance.policy}`].filter(Boolean).join(', ')} />
        <Row label="עדים" value={acc.witnesses.filter((w) => w.name || w.phone).map((w) => [w.name, w.phone].filter(Boolean).join(' ')).join(' · ')} />
        <Row label="מה קרה" value={acc.description} />
        <Row label="הקלטות קוליות" value={voices.length ? `${voices.length} (שמורות בטלפון)` : ''} />
      </div>

      <PhotoGrid photos={photos} />

      <ShareBox acc={acc} photos={photos} />

      <div className="delete-area">
        {!confirmDelete ? (
          <button type="button" className="text-button danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="inline-icon" aria-hidden="true" /> למחוק את התאונה הזאת
          </button>
        ) : (
          <div className="confirm-box">
            <p>בטוח למחוק את התאונה? אם מתחרטים – אפשר להחזיר אותה מיד אחרי המחיקה.</p>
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
