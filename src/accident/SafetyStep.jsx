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
          <TriangleAlert className="inline-icon" aria-hidden="true" /> קודם כול – לעצור במקום בטוח
        </p>
        <p>לפני שעונים על שאלות או מצלמים – לוודא שאנחנו לא עומדים על הכביש.</p>
      </div>

      <div className="checklist">
        <p className="checklist-title">על כל כביש:</p>
        <ul>
          <li>להדליק אורות מצוקה (המשולש האדום ברכב)</li>
          <li>אם הרכב נוסע ואין פצועים – לצלם את מיקום הרכבים ואז להוציא אותם מנתיב הנסיעה</li>
          <li>לא לעמוד בין הרכבים ולא מאחוריהם</li>
        </ul>
      </div>

      <div className="checklist highway">
        <p className="checklist-title">
          בכביש מהיר או בין-עירוני:
        </p>
        <ul>
          <li>ללבוש אפוד זוהר עוד לפני שיוצאים מהרכב</li>
          <li>לצאת מהדלת שבצד השוליים – לא לצד הכביש</li>
          <li>לעמוד מחוץ לכביש, מאחורי מעקה הבטיחות אם יש</li>
          <li>להציב משולש אזהרה במרחק מאחורי הרכב</li>
          <li>אם אי אפשר לצאת בבטחה – להישאר ברכב עם חגורה ולחייג 100</li>
        </ul>
      </div>

      <a className="call-button police small" href="tel:100">
        <Phone className="inline-icon" aria-hidden="true" /> צריך עזרה? משטרה – 100
      </a>
      <CallContact profile={profile} small />

      <button type="button" className="big-action success" onClick={onConfirm}>
        <CircleCheck className="inline-icon" aria-hidden="true" /> אנחנו במקום בטוח – אפשר להמשיך
      </button>
    </section>
  )
}

function Injured({ answer, onAnswer, profile }) {
  return (
    <section className="safety">
      <p className="question">האם מישהו נפגע?</p>
      <div className="yes-no">
        <button
          type="button"
          className={`choice ${answer === 'yes' ? 'selected danger' : ''}`}
          onClick={() => onAnswer('yes')}
          aria-pressed={answer === 'yes'}
        >
          כן
        </button>
        <button
          type="button"
          className={`choice ${answer === 'no' ? 'selected ok' : ''}`}
          onClick={() => onAnswer('no')}
          aria-pressed={answer === 'no'}
        >
          לא
        </button>
      </div>

      {answer === 'yes' && (
        <div className="emergency">
          <p className="emergency-title">לחייג עכשיו:</p>
          <a className="call-button mda" href="tel:101">
            <Phone className="inline-icon" aria-hidden="true" /> מד"א – 101
          </a>
          <a className="call-button police" href="tel:100">
            <Phone className="inline-icon" aria-hidden="true" /> משטרה – 100
          </a>
          <a className="call-button fire" href="tel:102">
            <Phone className="inline-icon" aria-hidden="true" /> כבאות – 102
          </a>
          <CallContact profile={profile} small />
          <p className="warning">כשיש פצועים: לא להזיז את הרכבים ולחכות למשטרה.</p>
        </div>
      )}

      {answer === 'no' && (
        <p className="summary-ok">
          איזה מזל. עכשיו נאסוף את הפרטים בנחת, צעד אחרי צעד.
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
