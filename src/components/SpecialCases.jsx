import { t } from '../lib/i18n.js'
import { Ban, Car, CircleHelp, PersonStanding, Phone, Scooter, SquareParking, TriangleAlert } from 'lucide-react'
import { useState } from 'react'

// Situations that don't fit the usual flow. Short, calm instructions for each.
// General information only – not legal advice.
const CASES = [
  {
    id: 'fled',
    icon: PersonStanding,
    title: t('הנהג השני ברח'),
    steps: [
      t('לא לרדוף אחריו.'),
      t('מיד לרשום או לצלם: מספר הרכב, צבע, סוג הרכב, ולאן נסע.'),
      t('להתקשר למשטרה: 100.'),
      t('לבקש מאנשים שראו שם וטלפון (בשלב "עדים"). לשים לב אם יש מצלמות בחנויות או בצומת.'),
      t('אם מישהו נפגע, אפשר לתבוע נזקי גוף מ"קרנית" (קרן לנפגעי תאונות).')
    ],
    call: true
  },
  {
    id: 'refuses',
    icon: Ban,
    title: t('הנהג מסרב לתת פרטים'),
    steps: [
      t('לא להתווכח ולא להתעמת.'),
      t('להגיד בשקט שלפי החוק חובה להחליף פרטים.'),
      t('לצלם את מספר הרכב ואת הרכב מכמה כיוונים.'),
      t('אם הוא עדיין מסרב, להתקשר למשטרה: 100.')
    ],
    call: true
  },
  {
    id: 'uninsured',
    icon: CircleHelp,
    title: t('אין לו ביטוח או שהביטוח לא בתוקף'),
    steps: [
      t('בכל זאת לצלם את רישיון הנהיגה, רישיון הרכב ומספר הרכב.'),
      t('לרשום את זה בשלב "תיאור התאונה".'),
      t('על נזקי גוף אפשר לתבוע את "קרנית".'),
      t('על נזק לרכב כדאי לדבר עם סוכן הביטוח שלך. ביטוח מקיף עשוי לכסות.')
    ]
  },
  {
    id: 'parked',
    icon: SquareParking,
    title: t('פגעתי ברכב חונה ואין אף אחד'),
    steps: [
      t('לחפש את בעל הרכב בסביבה.'),
      t('אם אין, להשאיר פתק במקום בולט (על השמשה): שם, טלפון ומספר הרכב שלך.'),
      t('לצלם את הנזק, את מספר הרכב החונה ואת הפתק במקום.'),
      t('כדאי לדווח במשטרה.')
    ]
  },
  {
    id: 'many',
    icon: Car,
    title: t('יותר מרכב אחד מעורב'),
    steps: [
      t('למלא כאן את הנהג שהכי קשור לתאונה.'),
      t('את המסמכים של שאר הנהגים מצלמים בשלב "צילומים" (רישיון נהיגה, רישיון רכב, ביטוח).'),
      t('בשלב "תיאור התאונה" לכתוב או להקליט מי היה איפה.')
    ]
  },
  {
    id: 'walker',
    icon: Scooter,
    title: t('קורקינט, אופניים או הולך רגל'),
    steps: [
      t('קודם כול לבדוק שאין פגיעה. אם יש, מד"א 101.'),
      t('לבקש שם, טלפון ותעודה מזהה, ולצלם אותה.'),
      t('לצלם את המקום ואת הקורקינט/האופניים.'),
      t('למלא את הפרטים כמו של נהג רגיל. אפשר לדלג על מה שאין.')
    ]
  }
]

export default function SpecialCases() {
  const [open, setOpen] = useState(null)
  return (
    <details className="special-cases">
      <summary>
        <TriangleAlert className="inline-icon" aria-hidden="true" /> {t('מצב לא רגיל? (ברח, מסרב, אין ביטוח...)')}
      </summary>
      <div className="special-list">
        {CASES.map((c) => (
          <div key={c.id} className={`special-case ${open === c.id ? 'open' : ''}`}>
            <button type="button" className="special-title" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
              <c.icon className="inline-icon" aria-hidden="true" /> {c.title}
            </button>
            {open === c.id && (
              <div className="special-body">
                <ol>
                  {c.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
                {c.call && (
                  <a className="call-button police small" href="tel:100">
                    <Phone className="inline-icon" aria-hidden="true" /> {t('משטרה 100')}
                  </a>
                )}
              </div>
            )}
          </div>
        ))}
        <p className="field-hint">{t('מידע כללי בלבד, לא ייעוץ משפטי. בכל ספק, לשאול את סוכן הביטוח.')}</p>
      </div>
    </details>
  )
}
