import { t } from '../lib/i18n.js'
import { Share, Smartphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { canPromptInstall, isInstalled, isIos, onInstallChange, promptInstall } from '../lib/install.js'

// Explains (or does) "add to home screen", depending on the phone.
export default function InstallGuide() {
  const [, refresh] = useState(0)
  useEffect(() => onInstallChange(() => refresh((n) => n + 1)), [])

  if (isInstalled()) {
    return <p className="summary-ok">{t('✓ האפליקציה כבר מותקנת במסך הבית, ועובדת גם בלי אינטרנט.')}</p>
  }

  if (canPromptInstall()) {
    return (
      <button type="button" className="big-action" onClick={promptInstall}>
        <Smartphone className="inline-icon" aria-hidden="true" /> {t('להתקין במסך הבית')}
      </button>
    )
  }

  if (isIos()) {
    return (
      <ol className="install-steps">
        <li>{t('לפתוח את האתר בדפדפן')} <strong>Safari</strong></li>
        <li>{t('ללחוץ על כפתור השיתוף')} <Share className="inline-icon" aria-hidden="true" /> {t('(ריבוע עם חץ למעלה, בתחתית המסך)')}</li>
        <li>{t('לגלול ולבחור')} <strong>{t('"הוספה למסך הבית"')}</strong></li>
        <li>{t('ללחוץ')} <strong>{t('"הוסף"')}</strong>{t(', והאייקון יופיע במסך הבית')}</li>
      </ol>
    )
  }

  return (
    <ol className="install-steps">
      <li>{t('לפתוח את האתר בדפדפן')} <strong>Chrome</strong></li>
      <li>{t('ללחוץ על שלוש הנקודות')} <span aria-hidden="true">⋮</span> {t('למעלה')}</li>
      <li>{t('לבחור')} <strong>{t('"התקנת אפליקציה"')}</strong> {t('או')} <strong>{t('"הוספה למסך הבית"')}</strong></li>
    </ol>
  )
}
