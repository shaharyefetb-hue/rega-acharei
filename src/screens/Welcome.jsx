import { t } from '../lib/i18n.js'
import { IdCard, Phone, Siren } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { navigate, replaceRoute } from '../router.js'
import { BottomBar, MenuButton, Screen, ScreenTitle } from '../components/ui.jsx'
import { TextField } from '../components/fields.jsx'
import { getProfile, saveProfile } from '../lib/db.js'
import { ensureDeviceId } from '../lib/device.js'
import { TourCards } from './Tour.jsx'
import LanguageSwitch from '../components/LanguageSwitch.jsx'

export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v || '').trim())

// First time the app opens: a one-minute tour, then the email the report goes to.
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

  if (!p) return <Screen><p className="loading">{t('רגע...')}</p></Screen>

  const urgent = (
    <button type="button" className="urgent-skip" onClick={() => replaceRoute('/accident/start')}>
      <Siren className="inline-icon" aria-hidden="true" /> {t('קרתה תאונה עכשיו? להתחיל מיד')}
    </button>
  )

  if (part === 1) {
    const toForm = () => { setPart(2); window.scrollTo(0, 0) }
    return (
      <TourCards
        top={<><div className="welcome-lang"><LanguageSwitch compact /></div>{urgent}<p className="tour-welcome">{t('ברוכים הבאים ל"רגע אחרי". דקה אחת, ומכירים הכול')}</p></>}
        finalLabel={t('להמשיך')}
        onDone={toForm}
        onSkip={toForm}
      />
    )
  }

  if (part === 2) {
    const emailBad = tried && !isValidEmail(p.email)
    return (
      <Screen withBottomBar>
        {urgent}
        <ScreenTitle title={t('לאן לשלוח את הדוח?')} explain={t('בסוף כל תאונה אפשר לשלוח לכאן את הדוח המסודר, בלחיצה אחת.')} />
        <section className="form">
          <TextField
            label={t('המייל שלי')}
            type="email"
            inputMode="email"
            dir="ltr"
            value={p.email || ''}
            onChange={update('email')}
            placeholder="name@gmail.com"
            warning={emailBad ? t('צריך כתובת מייל מלאה, למשל name@gmail.com') : ''}
          />
          <p className="sub-form-title"><Phone className="inline-icon" aria-hidden="true" /> {t('איש קשר לחירום (אפשר גם אחר כך)')}</p>
          <p className="field-hint">{t('בדרך כלל אבא, אמא או בן/בת. יופיע כפתור גדול להתקשר אליו.')}</p>
          <TextField label={t('שם')} value={p.familyName || ''} onChange={update('familyName')} placeholder={t('לדוגמה: אבא')} />
          <TextField label={t('טלפון')} type="tel" inputMode="tel" value={p.familyPhone || ''} onChange={update('familyPhone')} placeholder={t('לדוגמה: 050-1234567')} />
        </section>
        <BottomBar onBack={() => { setPart(1); window.scrollTo(0, 0) }} onNext={finish} nextLabel={t('סיום')} nextVariant="success" />
      </Screen>
    )
  }

  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('מעולה! הכול מוכן.')} explain={t('עוד דבר אחד קצר, מתי שנוח. ככה ביום של תאונה הכול מוכן.')} />
      <MenuButton icon={IdCard} label={t('למלא את הפרטים שלי')} hint={t('מצלמים רישיון וביטוח, 3 דקות')} onClick={() => replaceRoute('/my-details')} />
      <BottomBar onNext={() => navigate('/')} nextLabel={t('לדף הבית')} />
    </Screen>
  )
}
