import { navigate } from '../router.js'
import { BottomBar, ComingSoon, HelpBox, Screen, ScreenTitle } from '../components/ui.jsx'

const goHome = () => navigate('/')

function InfoScreen({ title, explain, help, items }) {
  return (
    <Screen withBottomBar>
      <ScreenTitle title={title} explain={explain} />
      <HelpBox text={help} />
      <ComingSoon items={items} />
      <BottomBar onBack={goHome} />
    </Screen>
  )
}

export function MyDetails() {
  return (
    <InfoScreen
      title="הפרטים שלי"
      explain="הפרטים שלכם, שמורים מראש – כדי להראות או לשלוח לנהג השני."
      help="את המסך הזה ממלאים פעם אחת, בזמן רגוע. ביום של תאונה רק פותחים אותו ומראים לנהג השני."
      items={[
        'שם, תעודת זהות וטלפון',
        'פרטי הרכב והביטוח',
        'צילומים של הרישיון, רישיון הרכב ותעודת הביטוח',
        'כפתור "להראות לנהג השני" וכפתור "לשלוח בוואטסאפ"'
      ]}
    />
  )
}

export function History() {
  return (
    <InfoScreen
      title="התאונות הקודמות"
      explain="כל התאונות שנשמרו בטלפון הזה."
      help="כל תאונה נשמרת לבד. כאן אפשר לפתוח תאונה ישנה, להמשיך למלא אותה או לשלוח שוב את הדוח."
      items={['רשימה של כל התאונות לפי תאריך', 'פתיחה, המשך מילוי ושליחה מחדש של הדוח']}
    />
  )
}

export function NextDays() {
  return (
    <InfoScreen
      title="מה עושים בימים הבאים"
      explain="רשימה פשוטה של מה שצריך לעשות אחרי התאונה."
      help="אפשר לסמן וי ליד כל דבר שכבר נעשה. הרשימה היא עזרה כללית – כדאי לבדוק את הפרטים מול סוכן הביטוח."
      items={[
        'לדווח לחברת הביטוח או לסוכן',
        'לתאם שמאי ומוסך',
        'אם יש כאב או פגיעה – ללכת לבדיקה רפואית',
        'לשמור קבלות על כל הוצאה (גרר, מונית)'
      ]}
    />
  )
}

export function NotFound() {
  return (
    <Screen withBottomBar>
      <ScreenTitle title="המסך לא נמצא" explain="נחזור לדף הבית." />
      <BottomBar onNext={goHome} nextLabel="לדף הבית" />
    </Screen>
  )
}
