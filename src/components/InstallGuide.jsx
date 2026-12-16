import { Share, Smartphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { canPromptInstall, isInstalled, isIos, onInstallChange, promptInstall } from '../lib/install.js'

// Explains (or does) "add to home screen", depending on the phone.
export default function InstallGuide() {
  const [, refresh] = useState(0)
  useEffect(() => onInstallChange(() => refresh((n) => n + 1)), [])

  if (isInstalled()) {
    return <p className="summary-ok">✓ האפליקציה כבר מותקנת במסך הבית, ועובדת גם בלי אינטרנט.</p>
  }

  if (canPromptInstall()) {
    return (
      <button type="button" className="big-action" onClick={promptInstall}>
        <Smartphone className="inline-icon" aria-hidden="true" /> להתקין במסך הבית
      </button>
    )
  }

  if (isIos()) {
    return (
      <ol className="install-steps">
        <li>לפתוח את האתר בדפדפן <strong>Safari</strong></li>
        <li>ללחוץ על כפתור השיתוף <Share className="inline-icon" aria-hidden="true" /> (ריבוע עם חץ למעלה, בתחתית המסך)</li>
        <li>לגלול ולבחור <strong>"הוספה למסך הבית"</strong></li>
        <li>ללחוץ <strong>"הוסף"</strong> – והאייקון יופיע במסך הבית</li>
      </ol>
    )
  }

  return (
    <ol className="install-steps">
      <li>לפתוח את האתר בדפדפן <strong>Chrome</strong></li>
      <li>ללחוץ על שלוש הנקודות <span aria-hidden="true">⋮</span> למעלה</li>
      <li>לבחור <strong>"התקנת אפליקציה"</strong> או <strong>"הוספה למסך הבית"</strong></li>
    </ol>
  )
}
