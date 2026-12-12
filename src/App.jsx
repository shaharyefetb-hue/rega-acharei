import { useEffect, useState } from 'react'

// Stage 0: a simple "hello" screen that proves the app is online,
// can be installed to the home screen and opens without internet.
export default function App() {
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  return (
    <main className="screen">
      <img className="logo" src="./icon.svg" alt="" />
      <h1>רגע אחרי</h1>
      <p className="lead">שלום! האפליקציה עובדת.</p>

      <button className="big-button" type="button" disabled>
        קרתה תאונה – התחל
      </button>
      <p className="note">הכפתור יתחיל לעבוד בשלב הבא</p>

      <div className={online ? 'status ok' : 'status offline'}>
        {online ? 'יש חיבור לאינטרנט' : 'אין אינטרנט – והאפליקציה עדיין עובדת'}
      </div>
    </main>
  )
}
