import { t } from '../lib/i18n.js'
import { navigate } from '../router.js'
import { BottomBar, Screen, ScreenTitle } from '../components/ui.jsx'

const goHome = () => navigate('/')

export function NotFound() {
  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('המסך לא נמצא')} explain={t('נחזור לדף הבית.')} />
      <BottomBar onNext={goHome} nextLabel={t('לדף הבית')} />
    </Screen>
  )
}
