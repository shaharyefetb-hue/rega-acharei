import { useEffect, useRef, useState } from 'react'
import { navigate, replaceRoute } from '../router.js'
import { BottomBar, MenuButton, Screen, ScreenTitle } from '../components/ui.jsx'
import { TextField } from '../components/fields.jsx'
import { getProfile, saveProfile } from '../lib/db.js'
import { ensureDeviceId } from '../lib/device.js'

export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || '').trim())

// First time the app opens: what it is, then the email the report goes to.
// An accident always comes first – one button skips everything.
export default function Welcome() {
  const [part, setPart] = useState(1)
  const [p, setP] = useState(null)
  const ref = useRef(null)
  const [tried, setTried] = useState(false)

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

  const finish = async () => {
    setTried(true)
    if (!isValidEmail(ref.current.email)) return
    const next = { ...ref.current, email: ref.current.email.trim(), deviceId: ensureDeviceId(), registeredAt: Date.now() }
    await saveProfile(next)
    ref.current = next
    setPart(3)
    window.scrollTo(0, 0)
  }

  if (!p) return <Screen><p className="loading">רגע...</p></Screen>

  const urgent = (
    <button type="button" className="urgent-skip" onClick={() => replaceRoute('/accident/start')}>
      🚨 קרתה תאונה עכשיו? להתחיל מיד
    </button>
  )

  if (part === 1) {
    return (
      <Screen withBottomBar>
        {urgent}
        <header className="home-header">
          <img className="home-logo" src="./icon.svg" alt="" />
          <h1>ברוכים הבאים ל"רגע אחרי"</h1>
        </header>
        <ul className="practice-list">
          <li>🚗 אחרי תאונה, האפליקציה מובילה צעד אחרי צעד ואוספת את כל הפרטים מהנהג השני.</li>
          <li>📸 מצלמים את המסמכים – והפרטים מתמלאים לבד.</li>
          <li>📄 בסוף יוצא דוח מסודר לשלוח לביטוח או למשפחה.</li>
          <li>🔒 כל המידע נשמר רק בטלפון הזה. שום דבר לא נשלח בלי שבוחרים לשלוח.</li>
        </ul>
        <BottomBar onNext={() => { setPart(2); window.scrollTo(0, 0) }} nextLabel="הבא" />
      </Screen>
    )
  }

  if (part === 2) {
    const emailBad = tried && !isValidEmail(p.email)
    return (
      <Screen withBottomBar>
        {urgent}
        <ScreenTitle title="לאן לשלוח את הדוח?" explain="בסוף כל תאונה אפשר לשלוח לכאן את הדוח המסודר, בלחיצה אחת." />
        <section className="form">
          <TextField
            label="המייל שלי"
            type="email"
            inputMode="email"
            dir="ltr"
            value={p.email || ''}
            onChange={update('email')}
            placeholder="name@gmail.com"
            warning={emailBad ? 'צריך כתובת מייל מלאה, למשל name@gmail.com' : ''}
          />
          <p className="sub-form-title">📞 איש קשר לחירום (אפשר גם אחר כך)</p>
          <p className="field-hint">בדרך כלל אבא, אמא או בן/בת – יופיע כפתור גדול להתקשר אליו.</p>
          <TextField label="שם" value={p.familyName || ''} onChange={update('familyName')} placeholder="לדוגמה: אבא" />
          <TextField label="טלפון" type="tel" inputMode="tel" value={p.familyPhone || ''} onChange={update('familyPhone')} placeholder="לדוגמה: 050-1234567" />
        </section>
        <BottomBar onBack={() => setPart(1)} onNext={finish} nextLabel="סיום" nextVariant="success" />
      </Screen>
    )
  }

  return (
    <Screen withBottomBar>
      <ScreenTitle title="מעולה! מה עכשיו?" explain="שני דברים קצרים, בזמן רגוע – ואז ביום של תאונה הכול מוכן." />
      <MenuButton icon="🪪" label="למלא את הפרטים שלי" hint="מצלמים רישיון וביטוח – 3 דקות" onClick={() => replaceRoute('/my-details')} />
      <MenuButton icon="🎓" label="לתרגל פעם אחת" hint="לעבור על כל השלבים בלי תאונה אמיתית" onClick={() => replaceRoute('/practice')} />
      <BottomBar onNext={() => navigate('/')} nextLabel="לדף הבית" />
    </Screen>
  )
}
