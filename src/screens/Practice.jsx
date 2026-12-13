import { useState } from 'react'
import { navigate, replaceRoute } from '../router.js'
import { BottomBar, MenuButton, Screen, ScreenTitle } from '../components/ui.jsx'
import { createAccident, deleteAccident, listAccidents } from '../lib/db.js'

// Removes earlier practice runs, so they never pile up in the history.
async function clearOldPractice() {
  for (const a of await listAccidents()) if (a.practice) await deleteAccident(a.id)
}

// "Practice": go through the whole accident flow on a calm day.
export function PracticeStart() {
  const [busy, setBusy] = useState(false)
  const start = async () => {
    setBusy(true)
    await clearOldPractice()
    const id = await createAccident({ practice: true })
    replaceRoute(`/accident/${id}/1`)
  }
  return (
    <Screen withBottomBar>
      <ScreenTitle title="🎓 תרגול" explain="עוברים על כל השלבים, כאילו קרתה תאונה – כדי שביום אמת זה יהיה מוכר." />
      <ul className="practice-list">
        <li>📵 לא מתקשרים לאף אחד – גם לא למשטרה או למד"א.</li>
        <li>📤 לא שולחים שום דבר לאף אחד.</li>
        <li>🧹 בסוף התרגול הכול נמחק.</li>
        <li>📸 אפשר לצלם כל דבר – למשל את הרישיון שלך במקום של הנהג השני.</li>
      </ul>
      <MenuButton icon="▶️" label={busy ? 'רגע...' : 'להתחיל לתרגל'} onClick={busy ? undefined : start} />
      <BottomBar onBack={() => navigate('/')} />
    </Screen>
  )
}

export function PracticeDone() {
  return (
    <Screen withBottomBar>
      <div className="practice-done">
        <p className="practice-done-icon" aria-hidden="true">👏</p>
        <h1>כל הכבוד!</h1>
        <p className="explain">סיימת את כל התרגול. ביום אמת זה בדיוק אותו דבר – לוחצים "קרתה תאונה" והולכים צעד אחרי צעד.</p>
        <p className="explain">כל מה שמילאת וצילמת בתרגול נמחק.</p>
      </div>
      <MenuButton icon="💬" label="איך היה? 4 שאלות קצרות" hint="עוזר לשפר את האפליקציה" onClick={() => navigate('/feedback/practice')} />
      <MenuButton icon="🔁" label="לתרגל שוב" onClick={() => navigate('/practice')} />
      <BottomBar onNext={() => navigate('/')} nextLabel="לדף הבית" nextVariant="success" />
    </Screen>
  )
}
