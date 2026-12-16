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
      const how = await shareFile(blob, reportFileName(acc), 'דוח תאונה')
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
          <p className="details-title">לשלוח את הדוח</p>
          {family?.email && (
            <>
              <button type="button" className="big-action" onClick={() => emailReport(acc, family)}>
                <Mail className="inline-icon" aria-hidden="true" /> לשלוח למייל שלי
              </button>
              <p className="field-hint" dir="auto">נפתח המייל עם כל הפרטים, אל {family.email}. נשאר רק ללחוץ "שליחה".</p>
            </>
          )}
          <button type="button" className="big-action" onClick={sendPdf} disabled={!!busy}>
            {busy ? (
              <>
                <span className="mini-spinner" aria-hidden="true" />
                {busy.total ? ` מכינים את הדוח... (עמוד ${busy.done} מתוך ${busy.total})` : ' מכינים את הדוח...'}
              </>
            ) : (
              <><FileText className="inline-icon" aria-hidden="true" /> לשלוח דוח מסודר (PDF)</>
            )}
          </button>
          <p className="field-hint">עם כל הפרטים, הצילומים והמסמכים. אפשר לבחור וואטסאפ, מייל או כל אפליקציה אחרת.</p>

          {family?.familyPhone && (
            <button type="button" className="big-action secondary" onClick={() => sendText(family.familyPhone)}>
              <Users className="inline-icon" aria-hidden="true" /> לשלוח את הפרטים ל{family.familyName || 'איש הקשר'} בוואטסאפ
            </button>
          )}
          <button type="button" className="big-action secondary" onClick={() => sendText()}>
            <MessageCircle className="inline-icon" aria-hidden="true" /> לשלוח את הפרטים בהודעה
          </button>

          {result === 'shared' && <p className="summary-ok">✓ נשלח</p>}
          {result === 'downloaded' && <p className="summary-ok">✓ הדוח נשמר בהורדות של המכשיר</p>}
          {result === 'error' && <p className="field-warning">משהו השתבש בהכנת הדוח. אפשר לנסות שוב, או לשלוח את הפרטים בהודעה.</p>}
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
