import { useEffect, useState } from 'react'
import { navigate, replaceRoute } from '../router.js'
import { CirclePlay, CircleHelp, ClipboardList, FolderOpen, IdCard, Settings, Siren, Smartphone } from 'lucide-react'
import { MenuButton, Screen } from '../components/ui.jsx'
import InstallGuide from '../components/InstallGuide.jsx'
import { getProfile } from '../lib/db.js'
import { isInstalled } from '../lib/install.js'
import { CallContact, useProfile } from '../components/EmergencyContact.jsx'

// Small hints on the home screen, shown only until they are no longer needed.
function Banners() {
  const [profileEmpty, setProfileEmpty] = useState(false)
  const [installHidden, setInstallHidden] = useState(() => localStorage.getItem('hideInstall') === '1')
  const [installOpen, setInstallOpen] = useState(false)

  useEffect(() => {
    getProfile().then((p) => setProfileEmpty(!p || (!p.name && !p.plate && !p.policy)))
  }, [])

  return (
    <>
      {profileEmpty && (
        <button type="button" className="banner" onClick={() => navigate('/my-details')}>
          <IdCard className="banner-icon" aria-hidden="true" />
          <span>
            <strong>כדאי להתחיל כאן:</strong> למלא את הפרטים שלי פעם אחת (לצלם רישיון וביטוח). ככה ביום של תאונה הכול מוכן.
          </span>
        </button>
      )}
      {!isInstalled() && !installHidden && (
        <div className="banner install">
          <Smartphone className="banner-icon" aria-hidden="true" />
          <div>
            <strong>להתקין את האפליקציה במסך הבית</strong> – כדי שתעבוד גם בלי אינטרנט.
            {installOpen ? (
              <InstallGuide />
            ) : (
              <div className="small-actions">
                <button type="button" className="text-button" onClick={() => setInstallOpen(true)}>איך עושים את זה?</button>
                <button
                  type="button"
                  className="text-button muted"
                  onClick={() => {
                    localStorage.setItem('hideInstall', '1')
                    setInstallHidden(true)
                  }}
                >
                  לא עכשיו
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default function Home() {
  const profile = useProfile()
  // First time: a short welcome and the email for reports.
  useEffect(() => {
    if (profile && !profile.registeredAt) replaceRoute('/welcome')
  }, [profile])
  return (
    <Screen>
      <header className="home-header">
        <img className="home-logo" src="./icon.svg" alt="" />
        <h1>רגע אחרי</h1>
        <p className="explain">עוזרת לאסוף את כל הפרטים אחרי תאונה – צעד אחרי צעד</p>
      </header>

      <MenuButton
        variant="danger"
        icon={Siren}
        label="קרתה תאונה"
        hint="ללחוץ כאן כדי להתחיל"
        onClick={() => navigate('/accident/start')}
      />
      <CallContact profile={profile} small />

      <Banners />

      <div className="menu-list">
        <MenuButton icon={IdCard} label="הפרטים שלי" hint="להראות לנהג השני" onClick={() => navigate('/my-details')} />
        <MenuButton icon={FolderOpen} label="התאונות הקודמות" onClick={() => navigate('/history')} />
        <MenuButton icon={CirclePlay} label="סיור קצר באפליקציה" hint="דקה אחת – מה האפליקציה יודעת לעשות" onClick={() => navigate('/tour')} />
        <MenuButton icon={ClipboardList} label="מה עושים בימים הבאים" onClick={() => navigate('/next-days')} />
        <MenuButton icon={CircleHelp} label="שאלות נפוצות" onClick={() => navigate('/faq')} />
        <MenuButton icon={Settings} label="הגדרות" hint="איש קשר לחירום, לשלוח את האפליקציה, גיבוי" onClick={() => navigate('/settings')} />
      </div>
    </Screen>
  )
}
