import { Ban, Car, CircleHelp, PersonStanding, Phone, Scooter, SquareParking, TriangleAlert } from 'lucide-react'
import { useState } from 'react'

// Situations that don't fit the usual flow. Short, calm instructions for each.
// General information only – not legal advice.
const CASES = [
  {
    id: 'fled',
    icon: PersonStanding,
    title: 'הנהג השני ברח',
    steps: [
      'לא לרדוף אחריו.',
      'מיד לרשום או לצלם: מספר הרכב, צבע, סוג הרכב, ולאן נסע.',
      'להתקשר למשטרה – 100.',
      'לבקש מאנשים שראו – שם וטלפון (בשלב "עדים"). לשים לב אם יש מצלמות בחנויות או בצומת.',
      'אם מישהו נפגע – אפשר לתבוע נזקי גוף מ"קרנית" (קרן לנפגעי תאונות).'
    ],
    call: true
  },
  {
    id: 'refuses',
    icon: Ban,
    title: 'הנהג מסרב לתת פרטים',
    steps: [
      'לא להתווכח ולא להתעמת.',
      'להגיד בשקט שלפי החוק חובה להחליף פרטים.',
      'לצלם את מספר הרכב ואת הרכב מכמה כיוונים.',
      'אם הוא עדיין מסרב – להתקשר למשטרה – 100.'
    ],
    call: true
  },
  {
    id: 'uninsured',
    icon: CircleHelp,
    title: 'אין לו ביטוח או שהביטוח לא בתוקף',
    steps: [
      'בכל זאת לצלם את רישיון הנהיגה, רישיון הרכב ומספר הרכב.',
      'לרשום את זה בשלב "תיאור התאונה".',
      'נזקי גוף – אפשר לתבוע מ"קרנית".',
      'נזק לרכב – לדבר עם סוכן הביטוח שלך (ביטוח מקיף עשוי לכסות).'
    ]
  },
  {
    id: 'parked',
    icon: SquareParking,
    title: 'פגעתי ברכב חונה ואין אף אחד',
    steps: [
      'לחפש את בעל הרכב בסביבה.',
      'אם אין – להשאיר פתק במקום בולט (על השמשה): שם, טלפון ומספר הרכב שלך.',
      'לצלם את הנזק, את מספר הרכב החונה ואת הפתק במקום.',
      'כדאי לדווח במשטרה.'
    ]
  },
  {
    id: 'many',
    icon: Car,
    title: 'יותר מרכב אחד מעורב',
    steps: [
      'למלא כאן את הנהג שהכי קשור לתאונה.',
      'את המסמכים של כל שאר הנהגים – לצלם בשלב "צילומים" (רישיון נהיגה, רישיון רכב, ביטוח).',
      'בשלב "תיאור התאונה" לכתוב או להקליט מי היה איפה.'
    ]
  },
  {
    id: 'walker',
    icon: Scooter,
    title: 'קורקינט, אופניים או הולך רגל',
    steps: [
      'קודם כול – לבדוק שאין פגיעה. אם יש – מד"א 101.',
      'לבקש שם, טלפון ותעודה מזהה, ולצלם אותה.',
      'לצלם את המקום ואת הקורקינט/האופניים.',
      'למלא את הפרטים כאן כמו של נהג רגיל – אפשר לדלג על מה שאין.'
    ]
  }
]

export default function SpecialCases() {
  const [open, setOpen] = useState(null)
  return (
    <details className="special-cases">
      <summary>
        <TriangleAlert className="inline-icon" aria-hidden="true" /> מצב לא רגיל? (ברח, מסרב, אין ביטוח...)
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
                    <Phone className="inline-icon" aria-hidden="true" /> משטרה – 100
                  </a>
                )}
              </div>
            )}
          </div>
        ))}
        <p className="field-hint">מידע כללי בלבד, לא ייעוץ משפטי. בכל ספק – לשאול את סוכן הביטוח.</p>
      </div>
    </details>
  )
}
