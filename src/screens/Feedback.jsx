import { t } from '../lib/i18n.js'
import { Angry, Frown, Heart, Laugh, Meh, Smile } from 'lucide-react'
import { useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, Screen, ScreenTitle } from '../components/ui.jsx'
import { TextField } from '../components/fields.jsx'
import { useProfile } from '../components/EmergencyContact.jsx'
import { sendFeedback } from '../lib/feedback.js'

const EASE = [
  ['1', Angry, t('קשה מאוד')],
  ['2', Frown, t('קשה')],
  ['3', Meh, t('בסדר')],
  ['4', Smile, t('קל')],
  ['5', Laugh, t('קל מאוד')]
]
// Sent to the form in Hebrew whatever the app language (the form's answers are in Hebrew); shown translated.
const HARD = ['הכול היה ברור', 'הסריקה של המסמכים', 'המפה והמיקום', 'הצילומים', 'הקלדת הפרטים', 'שליחת הדוח', 'למצוא כפתורים', 'הטקסט קטן מדי']
const RECOMMEND = ['כן', 'אולי', 'לא']

// A short feedback form: 4 questions, all optional, big buttons.
// context = where it was opened from ("practice", "accident", "settings").
export default function Feedback({ context = 'settings' }) {
  const profile = useProfile()
  const [ease, setEase] = useState('')
  const [hard, setHard] = useState([])
  const [hardText, setHardText] = useState('')
  const [improve, setImprove] = useState('')
  const [recommend, setRecommend] = useState('')
  const [sent, setSent] = useState(false)

  const toggleHard = (h) => setHard((list) => (list.includes(h) ? list.filter((x) => x !== h) : [...list, h]))

  const submit = async () => {
    await sendFeedback(
      { ease, hard: [...hard, hardText.trim()].filter(Boolean).join(' | '), improve: improve.trim(), recommend },
      { email: profile?.email, context }
    )
    setSent(true)
    window.scrollTo(0, 0)
  }

  if (sent) {
    return (
      <Screen withBottomBar>
        <div className="practice-done">
          <Heart className="practice-done-icon" aria-hidden="true" />
          <h1>{t('תודה רבה!')}</h1>
          <p className="explain">{t('חוות הדעת שלך עוזרת לשפר את האפליקציה לכל המשפחה.')}</p>
        </div>
        <BottomBar onNext={() => navigate('/')} nextLabel={t('לדף הבית')} nextVariant="success" />
      </Screen>
    )
  }

  const nothing = !ease && !hard.length && !hardText.trim() && !improve.trim() && !recommend

  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('איך היה?')} explain={t('4 שאלות קצרות. אפשר לענות רק על מה שרוצים.')} />

      <section className="form">
        <p className="sub-form-title">{t('1. כמה קל היה להשתמש באפליקציה?')}</p>
        <div className="ease-row">
          {EASE.map(([v, Face, label]) => (
            <button key={v} type="button" className={`ease-choice ${ease === v ? 'selected' : ''}`} aria-pressed={ease === v} onClick={() => setEase(v)}>
              <span className="ease-face" aria-hidden="true"><Face /></span>
              {label}
            </button>
          ))}
        </div>

        <p className="sub-form-title">{t('2. איפה היה קשה או לא ברור?')}</p>
        <div className="chips">
          {HARD.map((h) => (
            <button key={h} type="button" className={`chip ${hard.includes(h) ? 'selected' : ''}`} aria-pressed={hard.includes(h)} onClick={() => toggleHard(h)}>
              {hard.includes(h) ? '✓ ' : ''}{t(h)}
            </button>
          ))}
        </div>
        <TextField label={t('משהו אחר?')} value={hardText} onChange={setHardText} multiline />

        <p className="sub-form-title">{t('3. מה היה עוזר לשפר את האפליקציה?')}</p>
        <TextField label={t('רעיון, בקשה או משהו שחסר')} value={improve} onChange={setImprove} multiline />

        <p className="sub-form-title">{t('4. היית ממליץ/ה עליה למשפחה ולחברים?')}</p>
        <div className="yes-no three">
          {RECOMMEND.map((r) => (
            <button key={r} type="button" className={`choice ${recommend === r ? 'selected ok' : ''}`} aria-pressed={recommend === r} onClick={() => setRecommend(r)}>
              {t(r)}
            </button>
          ))}
        </div>
        <p className="field-hint">{t('יחד עם התשובות נשלחים המייל שלך וסוג הטלפון, בלי שום פרט מהתאונות.')}</p>
      </section>

      <BottomBar onBack={() => navigate('/')} onNext={nothing ? undefined : submit} nextLabel={t('לשלוח')} nextVariant="success" />
    </Screen>
  )
}
