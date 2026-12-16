import { t } from '../lib/i18n.js'
import { Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Phone } from 'lucide-react'
import { getProfile } from '../lib/db.js'
import { reportText, shareText } from '../lib/report.js'

// The emergency contact (usually a parent or a son/daughter) – set once in Settings
// (stored as familyName / familyPhone).

export function useProfile() {
  const [profile, setProfile] = useState(null)
  useEffect(() => {
    let alive = true
    getProfile().then((p) => alive && setProfile(p))
    return () => { alive = false }
  }, [])
  return profile
}

export const contactName = (p) => p?.familyName || t('איש הקשר')
const telOf = (phone) => phone.replace(/[^\d+]/g, '')

// A big "call" button. Shows nothing until a contact is set.
export function CallContact({ profile, small = false }) {
  if (!profile?.familyPhone) return null
  return (
    <a className={`call-button contact${small ? ' small' : ''}`} href={`tel:${telOf(profile.familyPhone)}`}>
      <Phone className="inline-icon" aria-hidden="true" /> {t('להתקשר ל{0}', [contactName(profile)])}
    </a>
  )
}

// In every accident step: send what was collected so far, to get help right now.
export function AskContactForHelp({ acc }) {
  const profile = useProfile()
  if (!profile?.familyPhone) return null
  return (
    <div className="ask-help">
      <button type="button" className="text-button real-send" onClick={() => shareText(reportText(acc, profile), profile.familyPhone)}>
        <Users className="inline-icon" aria-hidden="true" /> {t('לשלוח ל{0} את מה שיש עד עכשיו', [contactName(profile)])}
      </button>
    </div>
  )
}
