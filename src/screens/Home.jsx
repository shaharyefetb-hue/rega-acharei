import { navigate } from '../router.js'
import { MenuButton, Screen } from '../components/ui.jsx'

export default function Home() {
  return (
    <Screen>
      <header className="home-header">
        <img className="home-logo" src="./icon.svg" alt="" />
        <h1>רגע אחרי</h1>
        <p className="explain">עוזרת לאסוף את כל הפרטים אחרי תאונה – צעד אחרי צעד</p>
      </header>

      <MenuButton
        variant="danger"
        icon="🚨"
        label="קרתה תאונה"
        hint="ללחוץ כאן כדי להתחיל"
        onClick={() => navigate('/accident/start')}
      />

      <div className="menu-list">
        <MenuButton icon="🪪" label="הפרטים שלי" hint="להראות לנהג השני" onClick={() => navigate('/my-details')} />
        <MenuButton icon="📁" label="התאונות הקודמות" onClick={() => navigate('/history')} />
        <MenuButton icon="📋" label="מה עושים בימים הבאים" onClick={() => navigate('/next-days')} />
      </div>
    </Screen>
  )
}
