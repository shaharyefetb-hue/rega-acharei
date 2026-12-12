import { navigate } from '../router.js'
import { BottomBar, Screen, ScreenTitle } from '../components/ui.jsx'

const goHome = () => navigate('/')

export function NotFound() {
  return (
    <Screen withBottomBar>
      <ScreenTitle title="המסך לא נמצא" explain="נחזור לדף הבית." />
      <BottomBar onNext={goHome} nextLabel="לדף הבית" />
    </Screen>
  )
}
