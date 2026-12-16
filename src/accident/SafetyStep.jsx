import { t } from '../lib/i18n.js'
import { CircleCheck, Phone } from 'lucide-react'
import { TriangleAlert } from 'lucide-react'
import { CallContact, useProfile } from '../components/EmergencyContact.jsx'

// Step 1, in two parts:
// A. Before any question – stop in a safe place (especially on a highway).
// B. Is anyone hurt? → emergency calls, or a short safety checklist.

function SafePlace({ onConfirm, profile }) {
  return (
    <section className="safety">
      <div className="safety-alert">
        <p className="safety-alert-title">
          <TriangleAlert className="inline-icon" aria-hidden="true" /> {t('עוצרים במקום בטוח')}
        </p>
        <p>{t('לא עומדים על הכביש. רק אחרי זה עונים על שאלות ומצלמים.')}</p>
      </div>

      <div className="checklist">
        <p className="checklist-title">{t('בכל כביש')}</p>
        <ul>
          <li>{t('להדליק אורות מצוקה (המשולש האדום ברכב)')}</li>
          <li>{t('אם אין פצועים והרכב נוסע: לצלם איפה הרכבים עומדים, ואז להזיז אותם מהנתיב')}</li>
          <li>{t('לא לעמוד בין הרכבים או מאחוריהם')}</li>
        </ul>
      </div>

      <div className="checklist highway">
        <p className="checklist-title">
          {t('בכביש מהיר או בין עירוני')}
        </p>
        <ul>
          <li>{t('ללבוש אפוד זוהר לפני שיוצאים מהרכב')}</li>
          <li>{t('לצאת מהדלת שבצד השוליים')}</li>
          <li>{t('לעמוד מחוץ לכביש, מאחורי המעקה אם יש')}</li>
          <li>{t('להציב משולש אזהרה הרחק מאחורי הרכב')}</li>
          <li>{t('אם אי אפשר לצאת בבטחה: להישאר ברכב, עם חגורה, ולחייג 100')}</li>
        </ul>
      </div>

      <a className="call-button police small" href="tel:100">
        <Phone className="inline-icon" aria-hidden="true" /> {t('משטרה 100')}
      </a>
      <CallContact profile={profile} small />

      <button type="button" className="big-action success" onClick={onConfirm}>
        <CircleCheck className="inline-icon" aria-hidden="true" /> {t('אנחנו במקום בטוח, להמשיך')}
      </button>
    </section>
  )
}

function Injured({ answer, onAnswer, profile }) {
  return (
    <section className="safety">
      <p className="question">{t('האם מישהו נפגע?')}</p>
      <div className="yes-no">
        <button
          type="button"
          className={`choice ${answer === 'yes' ? 'selected danger' : ''}`}
          onClick={() => onAnswer('yes')}
          aria-pressed={answer === 'yes'}
        >
          {t('כן')}
        </button>
        <button
          type="button"
          className={`choice ${answer === 'no' ? 'selected ok' : ''}`}
          onClick={() => onAnswer('no')}
          aria-pressed={answer === 'no'}
        >
          {t('לא')}
        </button>
      </div>

      {answer === 'yes' && (
        <div className="emergency">
          <p className="emergency-title">{t('לחייג עכשיו:')}</p>
          <a className="call-button mda" href="tel:101">
            <Phone className="inline-icon" aria-hidden="true" /> {t('מד"א 101')}
          </a>
          <a className="call-button police" href="tel:100">
            <Phone className="inline-icon" aria-hidden="true" /> {t('משטרה 100')}
          </a>
          <a className="call-button fire" href="tel:102">
            <Phone className="inline-icon" aria-hidden="true" /> {t('כבאות 102')}
          </a>
          <CallContact profile={profile} small />
          <p className="warning">{t('כשיש פצועים: לא להזיז את הרכבים ולחכות למשטרה.')}</p>
        </div>
      )}

      {answer === 'no' && (
        <p className="summary-ok">
          {t('איזה מזל. עכשיו נאסוף את הפרטים בנחת, צעד אחרי צעד.')}
        </p>
      )}
      {answer === 'no' && <CallContact profile={profile} small />}
    </section>
  )
}

export default function SafetyStep({ acc, set }) {
  const profile = useProfile()
  if (!acc.safeConfirmed) return <SafePlace profile={profile} onConfirm={() => set({ safeConfirmed: true })} />
  return <Injured profile={profile} answer={acc.injured} onAnswer={(v) => set({ injured: v })} />
}
