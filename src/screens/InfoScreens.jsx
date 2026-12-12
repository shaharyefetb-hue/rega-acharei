import { navigate } from '../router.js'
import { BottomBar, ComingSoon, HelpBox, Screen, ScreenTitle } from '../components/ui.jsx'

const goHome = () => navigate('/')

export function NextDays() {
  return (
    <Screen withBottomBar>
      <ScreenTitle title="מה עושים בימים הבאים" explain="רשימה פשוטה של מה שצריך לעשות אחרי התאונה." />
      <HelpBox text="אפשר יהיה לסמן וי ליד כל דבר שכבר נעשה. הרשימה היא עזרה כללית – כדאי לבדוק את הפרטים מול סוכן הביטוח." />
      <ComingSoon
        items={[
          'לדווח לחברת הביטוח או לסוכן',
          'לתאם שמאי ומוסך',
          'אם יש כאב או פגיעה – ללכת לבדיקה רפואית',
          'לשמור קבלות על כל הוצאה (גרר, מונית)'
        ]}
      />
      <BottomBar onBack={goHome} />
    </Screen>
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
