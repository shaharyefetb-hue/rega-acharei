import { CalendarPlus, FileText, Phone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, HelpBox, Screen, ScreenTitle } from '../components/ui.jsx'
import ReadAloud from '../components/ReadAloud.jsx'
import { getProfile, listAccidents, saveAccident } from '../lib/db.js'
import { formatDateTime } from '../lib/format.js'
import { dayAt, reminderFile } from '../lib/calendar.js'
import { shareFile } from '../lib/report.js'

// What to do in the days after the accident – a simple checklist with ticks,
// saved with the most recent accident.

const TASKS = [
  {
    key: 'agent',
    title: 'לדווח לסוכן הביטוח או לחברת הביטוח',
    text: 'כדאי עוד היום או מחר. לספר מה קרה ולשלוח את הדוח מהאפליקציה.',
    reminder: { title: 'להתקשר לסוכן הביטוח על התאונה', days: 1 }
  },
  {
    key: 'report',
    title: 'לשלוח את דוח התאונה לסוכן',
    text: 'בסיכום התאונה יש כפתור "לשלוח דוח מסודר (PDF)".',
    action: 'report'
  },
  {
    key: 'medical',
    title: 'אם יש כאב או מכה – בדיקה רפואית',
    text: 'גם אם זה נראה קטן. כאבים בצוואר ובגב מופיעים לפעמים רק אחרי יום-יומיים. להגיד לרופא שזה אחרי תאונת דרכים, ולשמור את כל המסמכים. אם הנהג השני ברח או לא מבוטח – נזקי גוף תובעים מ"קרנית".'
  },
  {
    key: 'police',
    title: 'מתי צריך לדווח במשטרה',
    text: 'אם היו פצועים, או שהנהג השני ברח או לא מסר פרטים – לדווח במשטרה (100) או בתחנה הקרובה. תאונה קלה (בלי נפגעים) אפשר לדווח גם באתר המשטרה: gov.il ← "דיווח למשטרת ישראל על תאונת דרכים קלה". אישור משטרה נדרש לפעמים לתביעת פיצויים.'
  },
  {
    key: 'appraiser',
    title: 'לתאם שמאי ומוסך',
    text: 'חברת הביטוח או הסוכן יגידו לאיזה שמאי ומוסך ללכת. לא לתקן לפני שהשמאי ראה את הרכב.'
  },
  {
    key: 'receipts',
    title: 'לשמור קבלות על כל הוצאה',
    text: 'גרר, מונית, רכב חלופי, תרופות. אפשר לצלם את הקבלות.'
  },
  {
    key: 'sign',
    title: 'לא לחתום על שום מסמך מהצד השני',
    text: 'בלי להתייעץ קודם עם הסוכן. גם לא למסור הצהרה מוקלטת לחברת ביטוח של הצד השני לפני שמדברים עם הסוכן.'
  },
  {
    key: 'followup',
    title: 'לבדוק מה קורה עם הטיפול אחרי שבוע',
    text: 'אם לא חזרו אלינו – להתקשר שוב לסוכן.',
    reminder: { title: 'לבדוק עם הסוכן מה קורה עם התביעה', days: 7 }
  }
]

export default function NextDays() {
  const [acc, setAcc] = useState(undefined)
  const [me, setMe] = useState(null)
  const [note, setNote] = useState('')
  const ref = useRef(null)

  useEffect(() => {
    listAccidents().then((list) => {
      const latest = list.filter((a) => !a.practice).sort((a, b) => b.createdAt - a.createdAt)[0] || null
      ref.current = latest
      setAcc(latest)
    })
    getProfile().then(setMe)
  }, [])

  const toggle = (key) => {
    const next = { ...ref.current, nextDays: { ...(ref.current.nextDays || {}), [key]: !ref.current.nextDays?.[key] } }
    ref.current = next
    setAcc(next)
    saveAccident(next)
  }

  const remind = async (task) => {
    const start = dayAt(task.reminder.days)
    const blob = reminderFile({ title: task.reminder.title, details: 'תזכורת מהאפליקציה "רגע אחרי"', start })
    const how = await shareFile(blob, 'תזכורת.ics', task.reminder.title)
    setNote(how === 'cancelled' ? '' : 'פותחים את הקובץ שנשמר – והתזכורת נכנסת ליומן.')
  }

  if (acc === undefined) return <Screen><p className="loading">רגע...</p></Screen>
  const done = acc?.nextDays || {}
  const doneCount = TASKS.filter((t) => done[t.key]).length
  const agentPhone = me?.agentPhone || acc?.insurance?.agentPhone

  return (
    <Screen withBottomBar>
      <ScreenTitle title="מה עושים בימים הבאים" explain="רשימה פשוטה. מסמנים ✓ ליד כל דבר שכבר נעשה." />
      <ReadAloud text={TASKS.map((t) => `${t.title}. ${t.text}`).join(' ')} />
      <HelpBox text="הרשימה היא עזרה כללית. את הפרטים המדויקים כדאי לבדוק מול סוכן הביטוח." />

      {acc ? (
        <p className="next-for">
          לתאונה מ-{formatDateTime(acc.when)} · בוצעו {doneCount} מתוך {TASKS.length}
        </p>
      ) : (
        <p className="empty-note">עוד אין תאונה שמורה. אפשר לקרוא את הרשימה מראש.</p>
      )}

      {agentPhone && (
        <a className="call-button police" href={`tel:${agentPhone}`}>
          <Phone className="inline-icon" aria-hidden="true" /> להתקשר לסוכן הביטוח
        </a>
      )}

      <ul className="task-list">
        {TASKS.map((t) => (
          <li key={t.key} className={done[t.key] ? 'task done' : 'task'}>
            <label className="task-check">
              <input type="checkbox" checked={!!done[t.key]} disabled={!acc} onChange={() => toggle(t.key)} />
              <span className="task-title">{t.title}</span>
            </label>
            <p className="task-text">{t.text}</p>
            <div className="small-actions">
              {t.reminder && (
                <button type="button" className="text-button" onClick={() => remind(t)}>
                  <CalendarPlus className="inline-icon" aria-hidden="true" /> תזכורת ביומן ({t.reminder.days === 1 ? 'מחר' : `בעוד ${t.reminder.days} ימים`} ב-10:00)
                </button>
              )}
              {t.action === 'report' && acc && (
                <button type="button" className="text-button" onClick={() => navigate(`/accident/${acc.id}/9`)}>
                  <FileText className="inline-icon" aria-hidden="true" /> לפתוח את סיכום התאונה
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {note && <p className="summary-ok" role="status">{note}</p>}

      <BottomBar onBack={() => navigate('/')} />
    </Screen>
  )
}
