import { useEffect, useState } from 'react'
import { navigate } from '../router.js'
import { BottomBar, HelpBox, Screen, ScreenTitle } from '../components/ui.jsx'
import { listAccidents } from '../lib/db.js'
import { formatDateTime } from '../lib/format.js'

export default function History() {
  const [list, setList] = useState(null)

  useEffect(() => {
    listAccidents().then(setList)
  }, [])

  return (
    <Screen withBottomBar>
      <ScreenTitle title="התאונות הקודמות" explain="כל התאונות שנשמרו בטלפון הזה." />
      <HelpBox text="ללחוץ על תאונה כדי לראות את כל הפרטים שלה, להשלים מה שחסר או למחוק אותה." />

      {list === null && <p className="loading">רגע...</p>}
      {list && list.length === 0 && <p className="empty-note">עוד אין תאונות שמורות. ואיזה טוב שכך.</p>}

      {list && list.length > 0 && (
        <div className="menu-list">
          {list.map((a) => {
            const who = [a.car.plate && `רכב ${a.car.plate}`, a.driver.name].filter(Boolean).join(' · ')
            return (
              <button key={a.id} type="button" className="history-item" onClick={() => navigate(`/accident/${a.id}/9`)}>
                <span className="history-date">
                  <span aria-hidden="true">📅</span> {formatDateTime(a.when || a.createdAt)}
                </span>
                {who && <span className="history-who">{who}</span>}
                <span className={`status-pill ${a.practice ? 'practice' : a.status === 'done' ? 'done' : 'draft'}`}>
                  {a.practice ? 'תרגול' : a.status === 'done' ? 'הושלמה' : 'באמצע מילוי'}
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
