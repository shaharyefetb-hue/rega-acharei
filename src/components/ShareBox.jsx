import { t } from '../lib/i18n.js'
import { FileText, Mail, MessageCircle, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getProfile } from '../lib/db.js'
import { buildPdf, emailReport, reportFileName, reportText, shareFile, shareText } from '../lib/report.js'

// Sending the report: a PDF with everything (details + photos), or a short text message.
export default function ShareBox({ acc, photos }) {
  const [busy, setBusy] = useState(null) // null | { done, total }
  const [result, setResult] = useState(null)

  const sendPdf = async () => {
    setResult(null)
    setBusy({ done: 0, total: 0 })
    try {
      const me = await getProfile()
      const blob = await buildPdf(acc, me, photos, (done, total) => setBusy({ done, total }))
      const how = await shareFile(blob, reportFileName(acc), t('דוח תאונה'))
      setResult(how === 'downloaded' ? 'downloaded' : how === 'shared' ? 'shared' : null)
    } catch (err) {
      console.warn('pdf failed', err)
      setResult('error')
    } finally {
      setBusy(null)
    }
  }

  const sendText = async (phone) => {
    const me = await getProfile()
    await shareText(reportText(acc, me), phone)
  }

  return (
    <FamilyAware>
      {(family) => (
        <div className="share-box">
          <p className="details-title">{t('לשלוח את הדוח')}</p>
          {family?.email && (
            <>
              <button type="button" className="big-action" onClick={() => emailReport(acc, family)}>
                <Mail className="inline-icon" aria-hidden="true" /> {t('לשלוח למייל שלי')}
              </button>
              <p className="field-hint" dir="auto">{t('נפתח המייל עם כל הפרטים, אל {0}. נשאר רק ללחוץ "שליחה".', [family.email])}</p>
            </>
          )}
          <button type="button" className="big-action" onClick={sendPdf} disabled={!!busy}>
            {busy ? (
              <>
                <span className="mini-spinner" aria-hidden="true" />
                {busy.total ? t(' מכינים את הדוח... (עמוד {0} מתוך {1})', [busy.done, busy.total]) : t(' מכינים את הדוח...')}
              </>
            ) : (
              <><FileText className="inline-icon" aria-hidden="true" /> {t('לשלוח דוח מסודר (PDF)')}</>
            )}
          </button>
          <p className="field-hint">{t('עם כל הפרטים, הצילומים והמסמכים. אפשר לבחור וואטסאפ, מייל או כל אפליקציה אחרת.')}</p>

          {family?.familyPhone && (
            <button type="button" className="big-action secondary" onClick={() => sendText(family.familyPhone)}>
              <Users className="inline-icon" aria-hidden="true" /> {t('לשלוח את הפרטים ל{0} בוואטסאפ', [family.familyName || t('איש הקשר')])}
            </button>
          )}
          <button type="button" className="big-action secondary" onClick={() => sendText()}>
            <MessageCircle className="inline-icon" aria-hidden="true" /> {t('לשלוח את הפרטים בהודעה')}
          </button>

          {result === 'shared' && <p className="summary-ok">{t('✓ נשלח')}</p>}
          {result === 'downloaded' && <p className="summary-ok">{t('✓ הדוח נשמר בהורדות של המכשיר')}</p>}
          {result === 'error' && <p className="field-warning">{t('משהו השתבש בהכנת הדוח. אפשר לנסות שוב, או לשלוח את הפרטים בהודעה.')}</p>}
        </div>
      )}
    </FamilyAware>
  )
}

// Loads the family contact (from "Settings") once.
function FamilyAware({ children }) {
  const [profile, setProfile] = useState(null)
  useEffect(() => {
    getProfile().then((p) => setProfile(p || null))
  }, [])
  return children(profile)
}
