import { Download, HardDrive, Lock, Mail, MessageCircle, Phone, Share2, Smartphone, Upload, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, Screen, ScreenTitle } from '../components/ui.jsx'
import { SavedNote, TextField } from '../components/fields.jsx'
import InstallGuide from '../components/InstallGuide.jsx'
import { getProfile, saveProfile } from '../lib/db.js'
import { backupFileName, exportBackup, importBackup } from '../lib/backup.js'
import { shareFile, shareText } from '../lib/report.js'
import { APP_VERSION } from '../lib/update.js'

// The address the app is installed from (the same page the user is on, without the screen part).
const appLink = () => location.href.split('#')[0].split('?')[0]
const inviteText = () =>
  'מצאתי אפליקציה שעוזרת לאסוף את כל הפרטים אחרי תאונת דרכים, צעד אחרי צעד. היא בחינם, והמידע נשאר רק בטלפון.\n' +
  'לפתוח את הקישור ואז "הוספה למסך הבית":\n' +
  appLink()

export default function Settings() {
  const [p, setP] = useState(null)
  const ref = useRef(null)
  const fileRef = useRef(null)
  const [backupMsg, setBackupMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getProfile().then((x) => {
      ref.current = x
      setP(x)
    })
  }, [])

  const update = (field) => (value) => {
    const next = { ...ref.current, [field]: value }
    ref.current = next
    setP(next)
    saveProfile(next)
  }

  const doBackup = async () => {
    setBusy(true)
    setBackupMsg(null)
    try {
      const how = await shareFile(await exportBackup(), backupFileName(), 'גיבוי רגע אחרי')
      if (how !== 'cancelled') setBackupMsg({ ok: true, text: 'הגיבוי מוכן. כדאי לשמור אותו במקום בטוח (למשל לשלוח לעצמי במייל).' })
    } catch {
      setBackupMsg({ ok: false, text: 'משהו השתבש בהכנת הגיבוי. אפשר לנסות שוב.' })
    } finally {
      setBusy(false)
    }
  }

  const doRestore = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setBackupMsg(null)
    try {
      const { accidents } = await importBackup(file)
      const what = accidents === 1 ? 'נוספה תאונה אחת' : accidents === 0 ? 'לא היו תאונות בגיבוי' : `נוספו ${accidents} תאונות`
      setBackupMsg({ ok: true, text: `השחזור הצליח: ${what}, והפרטים שלי הושלמו.` })
      getProfile().then((x) => {
        ref.current = x
        setP(x)
      })
    } catch {
      setBackupMsg({ ok: false, text: 'הקובץ הזה לא נראה כמו גיבוי של "רגע אחרי".' })
    } finally {
      setBusy(false)
    }
  }

  if (!p) return <Screen><p className="loading">רגע...</p></Screen>

  return (
    <Screen withBottomBar>
      <ScreenTitle title="הגדרות" explain="דברים שמסדרים פעם אחת, בזמן רגוע." />

      <section className="form">
        <p className="sub-form-title"><Mail className="inline-icon" aria-hidden="true" /> המייל שלי</p>
        <p className="field-hint">לכאן שולחים את דוח התאונה בלחיצה אחת.</p>
        <TextField label="מייל" type="email" inputMode="email" dir="ltr" value={p.email || ''} onChange={update('email')} placeholder="name@gmail.com" />
      </section>

      <section className="form">
        <p className="sub-form-title"><Phone className="inline-icon" aria-hidden="true" /> איש קשר לחירום</p>
        <p className="field-hint">בדרך כלל אבא, אמא או בן/בת. בדף הבית ובמסך הבטיחות יופיע כפתור גדול להתקשר אליו, ובכל שלב אפשר לשלוח לו בוואטסאפ את מה שנאסף.</p>
        <TextField label="שם" value={p.familyName || ''} onChange={update('familyName')} placeholder="לדוגמה: אבא" />
        <TextField label="טלפון" type="tel" inputMode="tel" value={p.familyPhone || ''} onChange={update('familyPhone')} placeholder="לדוגמה: 050-1234567" />
      </section>

      <section className="form">
        <p className="sub-form-title"><Share2 className="inline-icon" aria-hidden="true" /> לשלוח את האפליקציה למישהו</p>
        <p className="field-hint">הודעה עם קישור והסבר קצר איך מתקינים.</p>
        <button type="button" className="big-action secondary" onClick={() => shareText(inviteText())}>
          <Share2 className="inline-icon" aria-hidden="true" /> לשלוח את האפליקציה
        </button>
        {p.familyPhone && (
          <button type="button" className="big-action secondary" onClick={() => shareText(inviteText(), p.familyPhone)}>
            <Users className="inline-icon" aria-hidden="true" /> לשלוח ל{p.familyName || 'איש הקשר'} בוואטסאפ
          </button>
        )}
      </section>

      <section className="form">
        <p className="sub-form-title"><Smartphone className="inline-icon" aria-hidden="true" /> התקנה במסך הבית</p>
        <p className="field-hint">ככה האפליקציה נפתחת בלחיצה ועובדת גם בלי אינטרנט.</p>
        <InstallGuide />
      </section>

      <section className="form">
        <p className="sub-form-title"><HardDrive className="inline-icon" aria-hidden="true" /> גיבוי</p>
        <p className="field-hint">קובץ אחד עם כל התאונות, הפרטים והתמונות, למקרה שמחליפים טלפון.</p>
        <button type="button" className="big-action secondary" onClick={doBackup} disabled={busy}>
          <Download className="inline-icon" aria-hidden="true" /> ליצור קובץ גיבוי
        </button>
        <button type="button" className="big-action secondary" onClick={() => fileRef.current.click()} disabled={busy}>
          <Upload className="inline-icon" aria-hidden="true" /> לשחזר מגיבוי
        </button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={doRestore} />
        <p className="field-hint">שחזור רק מוסיף. הוא לא מוחק שום דבר שכבר בטלפון.</p>
        {backupMsg && <p className={backupMsg.ok ? 'summary-ok' : 'field-warning'} role="status">{backupMsg.text}</p>}
      </section>

      <section className="form">
        <p className="sub-form-title"><Lock className="inline-icon" aria-hidden="true" /> פרטיות</p>
        <ul className="privacy-list">
          <li>כל הפרטים, התמונות וההקלטות נשמרים רק בטלפון הזה.</li>
          <li>שום דבר לא נשלח לשרת. שולחים רק כשבוחרים לשלוח (וואטסאפ, מייל).</li>
          <li>קריאת המסמכים נעשית בתוך הטלפון, גם בלי אינטרנט.</li>
          <li>המפה והכתובת משתמשות באינטרנט (OpenStreetMap). נשלח רק המיקום, בלי פרטים אישיים.</li>
          <li>חוות דעת נשלחת רק כשממלאים את השאלון ולוחצים "לשלוח". נשלחים המייל וסוג הטלפון, בלי שום פרט מהתאונות.</li>
        </ul>
      </section>

      <section className="form">
        <p className="sub-form-title"><MessageCircle className="inline-icon" aria-hidden="true" /> חוות דעת</p>
        <button type="button" className="big-action secondary" onClick={() => navigate('/feedback')}>
          <MessageCircle className="inline-icon" aria-hidden="true" /> לספר לנו מה דעתך
        </button>
      </section>

      <p className="app-version">רגע אחרי · גרסה {APP_VERSION}</p>
      <SavedNote />
      <BottomBar onBack={() => navigate('/')} />
    </Screen>
  )
}
