import { t } from '../lib/i18n.js'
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
    title: t('לדווח לסוכן הביטוח או לחברת הביטוח'),
    text: t('כדאי עוד היום או מחר. לספר מה קרה ולשלוח את הדוח מהאפליקציה.'),
    reminder: { title: t('להתקשר לסוכן הביטוח על התאונה'), days: 1 }
  },
  {
    key: 'report',
    title: t('לשלוח את דוח התאונה לסוכן'),
    text: t('בסיכום התאונה יש כפתור "לשלוח דוח מסודר (PDF)".'),
    action: 'report'
  },
  {
    key: 'medical',
    title: t('כאב או מכה? ללכת לבדיקה רפואית'),
    text: t('גם אם זה נראה קטן. כאבים בצוואר ובגב מופיעים לפעמים רק אחרי יום-יומיים. להגיד לרופא שזה אחרי תאונת דרכים, ולשמור את כל המסמכים. אם הנהג השני ברח או לא מבוטח, את נזקי הגוף תובעים מ"קרנית".')
  },
  {
    key: 'police',
    title: t('מתי צריך לדווח במשטרה'),
    text: t('אם היו פצועים, או שהנהג השני ברח או לא מסר פרטים, לדווח במשטרה (100) או בתחנה הקרובה. תאונה קלה (בלי נפגעים) אפשר לדווח גם באתר המשטרה: gov.il ← "דיווח למשטרת ישראל על תאונת דרכים קלה". אישור משטרה נדרש לפעמים לתביעת פיצויים.')
  },
  {
    key: 'appraiser',
    title: t('לתאם שמאי ומוסך'),
    text: t('חברת הביטוח או הסוכן יגידו לאיזה שמאי ומוסך ללכת. לא לתקן לפני שהשמאי ראה את הרכב.')
  },
  {
    key: 'receipts',
    title: t('לשמור קבלות על כל הוצאה'),
    text: t('גרר, מונית, רכב חלופי, תרופות. אפשר לצלם את הקבלות.')
  },
  {
    key: 'sign',
    title: t('לא לחתום על שום מסמך מהצד השני'),
    text: t('בלי להתייעץ קודם עם הסוכן. גם לא למסור הצהרה מוקלטת לחברת ביטוח של הצד השני לפני שמדברים עם הסוכן.')
  },
  {
    key: 'followup',
    title: t('לבדוק מה קורה עם הטיפול אחרי שבוע'),
    text: t('אם לא חזרו אלינו, להתקשר שוב לסוכן.'),
    reminder: { title: t('לבדוק עם הסוכן מה קורה עם התביעה'), days: 7 }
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
    const blob = reminderFile({ title: task.reminder.title, details: t('תזכורת מהאפליקציה "רגע אחרי"'), start })
    const how = await shareFile(blob, t('תזכורת.ics'), task.reminder.title)
    setNote(how === 'cancelled' ? '' : t('פותחים את הקובץ שנשמר, והתזכורת נכנסת ליומן.'))
  }

  if (acc === undefined) return <Screen><p className="loading">{t('רגע...')}</p></Screen>
  const done = acc?.nextDays || {}
  const doneCount = TASKS.filter((task) => done[task.key]).length
  const agentPhone = me?.agentPhone || acc?.insurance?.agentPhone

  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('מה עושים בימים הבאים')} explain={t('רשימה פשוטה. מסמנים ✓ ליד כל דבר שכבר נעשה.')} />
      <ReadAloud text={TASKS.map((task) => `${task.title}. ${task.text}`).join(' ')} />
      <HelpBox text={t('הרשימה היא עזרה כללית. את הפרטים המדויקים כדאי לבדוק מול סוכן הביטוח.')} />

      {acc ? (
        <p className="next-for">
          {t('לתאונה מ-{0} · בוצעו {1} מתוך {2}', [formatDateTime(acc.when), doneCount, TASKS.length])}
        </p>
      ) : (
        <p className="empty-note">{t('עוד אין תאונה שמורה. אפשר לקרוא את הרשימה מראש.')}</p>
      )}

      {agentPhone && (
        <a className="call-button police" href={`tel:${agentPhone}`}>
          <Phone className="inline-icon" aria-hidden="true" /> {t('להתקשר לסוכן הביטוח')}
        </a>
      )}

      <ul className="task-list">
        {TASKS.map((task) => (
          <li key={task.key} className={done[task.key] ? 'task done' : 'task'}>
            <label className="task-check">
              <input type="checkbox" checked={!!done[task.key]} disabled={!acc} onChange={() => toggle(task.key)} />
              <span className="task-title">{task.title}</span>
            </label>
            <p className="task-text">{task.text}</p>
            <div className="small-actions">
              {task.reminder && (
                <button type="button" className="text-button" onClick={() => remind(task)}>
                  <CalendarPlus className="inline-icon" aria-hidden="true" /> {task.reminder.days === 1 ? t('תזכורת ביומן (מחר ב-10:00)') : t('תזכורת ביומן (בעוד {0} ימים ב-10:00)', [task.reminder.days])}
                </button>
              )}
              {task.action === 'report' && acc && (
                <button type="button" className="text-button" onClick={() => navigate(`/accident/${acc.id}/9`)}>
                  <FileText className="inline-icon" aria-hidden="true" /> {t('לפתוח את סיכום התאונה')}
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
