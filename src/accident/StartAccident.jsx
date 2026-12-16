import { t } from '../lib/i18n.js'
import { CirclePlay, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { navigate, replaceRoute } from '../router.js'
import { BottomBar, MenuButton, Screen, ScreenTitle } from '../components/ui.jsx'
import { createAccident, findRecentDraft } from '../lib/db.js'
import { formatDateTime } from '../lib/format.js'

// "An accident happened": if there is an unfinished accident from the last hours,
// offer to continue it; otherwise start a new one right away.
export default function StartAccident() {
  const [draft, setDraft] = useState(undefined)
  const started = useRef(false)

  const startNew = async () => {
    const id = await createAccident()
    replaceRoute(`/accident/${id}/1`)
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    findRecentDraft().then((d) => {
      if (d) setDraft(d)
      else startNew()
    })
  }, [])

  if (!draft) return <Screen><p className="loading">{t('רגע...')}</p></Screen>

  return (
    <Screen withBottomBar>
      <ScreenTitle title={t('להמשיך מאיפה שעצרנו?')} explain={t('יש תאונה שהתחלנו למלא {0}.', [formatDateTime(draft.createdAt)])} />
      <MenuButton icon={CirclePlay} label={t('להמשיך את התאונה הזאת')} onClick={() => replaceRoute(`/accident/${draft.id}/1`)} />
      <MenuButton icon={Plus} label={t('זו תאונה חדשה')} hint={t('להתחיל מההתחלה')} onClick={startNew} />
      <BottomBar onBack={() => navigate('/')} />
    </Screen>
  )
}
