import { t } from '../lib/i18n.js'
import { Camera, CirclePlay, Eraser, MessageCircle, PhoneOff, RotateCcw, Send, ThumbsUp } from 'lucide-react'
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
      <ScreenTitle title={t('תרגול')} explain={t('עוברים על כל השלבים, כאילו קרתה תאונה, כדי שביום אמת זה יהיה מוכר.')} />
      <ul className="practice-list">
        <li><PhoneOff className="inline-icon" aria-hidden="true" /> {t('לא מתקשרים לאף אחד, גם לא למשטרה או למד"א.')}</li>
        <li><Send className="inline-icon" aria-hidden="true" /> {t('לא שולחים שום דבר לאף אחד.')}</li>
        <li><Eraser className="inline-icon" aria-hidden="true" /> {t('בסוף התרגול הכול נמחק.')}</li>
        <li><Camera className="inline-icon" aria-hidden="true" /> {t('אפשר לצלם כל דבר, למשל את הרישיון שלך במקום של הנהג השני.')}</li>
      </ul>
      <MenuButton icon={CirclePlay} label={busy ? t('רגע...') : t('להתחיל לתרגל')} onClick={busy ? undefined : start} />
      <BottomBar onBack={() => navigate('/')} />
    </Screen>
  )
}

export function PracticeDone() {
  return (
    <Screen withBottomBar>
      <div className="practice-done">
        <ThumbsUp className="practice-done-icon" aria-hidden="true" />
        <h1>{t('כל הכבוד!')}</h1>
        <p className="explain">{t('סיימת את כל התרגול. ביום אמת זה בדיוק אותו דבר: לוחצים "קרתה תאונה" והולכים צעד אחרי צעד.')}</p>
        <p className="explain">{t('כל מה שמילאת וצילמת בתרגול נמחק.')}</p>
      </div>
      <MenuButton icon={MessageCircle} label={t('איך היה? 4 שאלות קצרות')} hint={t('עוזר לשפר את האפליקציה')} onClick={() => navigate('/feedback/practice')} />
      <MenuButton icon={RotateCcw} label={t('לתרגל שוב')} onClick={() => navigate('/practice')} />
      <BottomBar onNext={() => navigate('/')} nextLabel={t('לדף הבית')} nextVariant="success" />
    </Screen>
  )
}
