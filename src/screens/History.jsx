import { t } from '../lib/i18n.js'
import { Calendar, MessageCircle, Trash2, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, HelpBox, Screen, ScreenTitle } from '../components/ui.jsx'
import { emptyOldTrash, listAccidents, restoreAccident } from '../lib/db.js'
import { formatDateTime } from '../lib/format.js'
import { shouldAskFeedback } from '../lib/feedback.js'

export default function History() {
  const [list, setList] = useState(null)
  const [justDeleted, setJustDeleted] = useState(() => Number(sessionStorage.getItem('justDeleted')) || null)

  useEffect(() => {
    sessionStorage.removeItem('justDeleted') // the "bring it back" offer shows only right after deleting
    emptyOldTrash().then(listAccidents).then(setList)
  }, [])

  const undo = async () => {
    await restoreAccident(justDeleted)
    setJustDeleted(null)
    setList(await listAccidents())
  }

  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('התאונות הקודמות')} explain={t('כל התאונות שנשמרו בטלפון הזה.')} />
      {justDeleted && (
        <div className="undo-box" role="status">
          <p><Trash2 className="inline-icon" aria-hidden="true" /> {t('התאונה נמחקה.')}</p>
          <button type="button" className="big-action secondary" onClick={undo}>
            <Undo2 className="inline-icon" aria-hidden="true" /> {t('טעות, להחזיר אותה')}
          </button>
        </div>
      )}
      <HelpBox text={t('ללחוץ על תאונה כדי לראות את כל הפרטים שלה, להשלים מה שחסר או למחוק אותה.')} />
      {list && list.some((a) => a.status === 'done' && !a.practice) && shouldAskFeedback() && (
        <button type="button" className="banner" onClick={() => navigate('/feedback/accident')}>
          <MessageCircle className="banner-icon" aria-hidden="true" />
          <span><strong>{t('איך היה להשתמש באפליקציה?')}</strong> {t('4 שאלות קצרות שעוזרות לשפר אותה.')}</span>
        </button>
      )}

      {list === null && <p className="loading">{t('רגע...')}</p>}
      {list && list.length === 0 && <p className="empty-note">{t('עוד אין תאונות שמורות. ואיזה טוב שכך.')}</p>}

      {list && list.length > 0 && (
        <div className="menu-list">
          {list.map((a) => {
            const who = [a.car.plate && t('רכב {0}', [a.car.plate]), a.driver.name].filter(Boolean).join(' · ')
            return (
              <button key={a.id} type="button" className="history-item" onClick={() => navigate(`/accident/${a.id}/9`)}>
                <span className="history-date">
                  <Calendar className="inline-icon" aria-hidden="true" /> {formatDateTime(a.when || a.createdAt)}
                </span>
                {who && <span className="history-who">{who}</span>}
                <span className={`status-pill ${a.practice ? 'practice' : a.status === 'done' ? 'done' : 'draft'}`}>
                  {a.practice ? t('תרגול') : a.status === 'done' ? t('הושלמה') : t('באמצע מילוי')}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <BottomBar onBack={() => navigate('/')} />
    </Screen>
  )
}
