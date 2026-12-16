import { isRtl, lang, t } from '../lib/i18n.js'
import { GraduationCap, Lock, WifiOff } from 'lucide-react'
import { useRef, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, Screen } from '../components/ui.jsx'

// A one-minute tour: what the app does, one picture per card.
// Shown on first open (before the short sign-up) and from the home screen.
const CARDS = [
  {
    img: 'home',
    title: t('ביום של תאונה, כפתור אחד'),
    text: t('לוחצים על הכפתור האדום, והאפליקציה מובילה צעד אחרי צעד. הכפתור הירוק מתקשר מיד לאיש קשר.')
  },
  {
    img: 'safety',
    title: t('קודם כול בטיחות'),
    text: t('מה לעשות על הכביש ולמי להתקשר. אפשר ללחוץ "להקריא לי" ולשמוע.')
  },
  {
    img: 'driver',
    title: t('מצלמים, והפרטים מתמלאים לבד'),
    text: t('מצלמים את הרישיון של הנהג השני, והשם, תעודת הזהות ומספר הרישיון נכתבים לבד.')
  },
  {
    img: 'summary',
    title: t('שום דבר לא נשכח'),
    text: t('האפליקציה בודקת מה עוד חסר, ומראה את כל הפרטים במקום אחד.')
  },
  {
    img: 'send',
    title: t('דוח מסודר בלחיצה'),
    text: t('שולחים את הדוח לביטוח, למייל או למשפחה בוואטסאפ.')
  },
  {
    icons: [WifiOff, Lock],
    title: t('עובדת גם בלי קליטה'),
    text: t('המידע נשמר רק בטלפון שלך, ושום דבר לא נשלח בלי שבוחרים לשלוח. והכול בחינם.')
  }
]

export function TourCards({ onDone, onSkip, finalLabel, top = null, extra = null }) {
  const [i, setI] = useState(0)
  const touch = useRef(null)
  const card = CARDS[i]
  const last = i === CARDS.length - 1
  const go = (n) => {
    if (n < 0) return
    if (n >= CARDS.length) return onDone()
    setI(n)
    window.scrollTo(0, 0)
  }
  // Right-to-left app: swiping right brings the next card, swiping left goes back.
  const onTouchStart = (e) => { touch.current = e.touches[0].clientX }
  const onTouchEnd = (e) => {
    if (touch.current == null) return
    const dx = e.changedTouches[0].clientX - touch.current
    touch.current = null
    // Swiping towards the start of the line moves forward: right in Hebrew, left in English.
    const forward = isRtl ? dx : -dx
    if (forward > 50) go(i + 1)
    else if (forward < -50) go(i - 1)
  }

  return (
    <Screen withBottomBar>
      {top}
      <div className="tour-top">
        <span className="tour-count">{t('{0} מתוך {1}', [i + 1, CARDS.length])}</span>
        {!last && (
          <button type="button" className="text-button muted" onClick={onSkip}>{t('דילוג')}</button>
        )}
      </div>
      <section className="tour-card" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} aria-live="polite">
        <h1>{card.title}</h1>
        <p className="explain">{card.text}</p>
        {card.img ? (
          <div className="tour-phone">
            <img src={`./tour/${lang === 'he' ? '' : lang + '/'}${card.img}.webp`} alt="" />
          </div>
        ) : (
          <p className="tour-icons" aria-hidden="true">{card.icons.map((Ic, n) => <Ic key={n} />)}</p>
        )}
        {last && extra}
      </section>
      <div className="tour-dots" aria-hidden="true">
        {CARDS.map((_, n) => <span key={n} className={n === i ? 'on' : ''} />)}
      </div>
      <BottomBar
        onBack={i > 0 ? () => go(i - 1) : undefined}
        onNext={() => go(i + 1)}
        nextLabel={last ? finalLabel : t('הבא')}
        nextVariant={last ? 'success' : 'primary'}
      />
    </Screen>
  )
}

// From the home screen.
export default function Tour() {
  return (
    <TourCards
      finalLabel={t('לדף הבית')}
      onDone={() => navigate('/')}
      onSkip={() => navigate('/')}
      extra={
        <button type="button" className="text-button tour-practice" onClick={() => navigate('/practice')}>
          <GraduationCap className="inline-icon" aria-hidden="true" /> {t('רוצים לנסות את כל השלבים? לתרגול מלא')}
        </button>
      }
    />
  )
}
