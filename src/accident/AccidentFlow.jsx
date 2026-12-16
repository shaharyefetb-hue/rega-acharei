import { t } from '../lib/i18n.js'
import { GraduationCap } from 'lucide-react'
import { House } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { goBack, navigate, replaceRoute } from '../router.js'
import { BottomBar, ComingSoon, HelpBox, ProgressBar, Screen, ScreenTitle } from '../components/ui.jsx'
import { SavedNote } from '../components/fields.jsx'
import { deleteAccident, getAccident, saveAccident, trashAccident } from '../lib/db.js'
import { STEPS } from './steps.js'
import SafetyStep from './SafetyStep.jsx'
import SummaryStep from './SummaryStep.jsx'
import { DescriptionStep, InsuranceStep, OtherCarStep, OtherDriverStep, PhotosStep, WhenWhereStep, WitnessesStep } from './StepForms.jsx'
import { accidentOwner, usePhotos } from '../lib/photos.js'
import ReadAloud from '../components/ReadAloud.jsx'
import { AskContactForHelp } from '../components/EmergencyContact.jsx'
import { voiceOwner } from '../components/VoiceNote.jsx'
import { autofillAccident } from '../lib/autofill.js'
import { useScanReader } from '../lib/useScanReader.js'

// In practice nothing real happens: calls and sending are stopped, with a short explanation.
function practiceBlock(target) {
  const link = target.closest('a[href]')
  const href = link?.getAttribute('href') || ''
  if (href.startsWith('tel:')) return t('בתרגול לא מתקשרים באמת. ביום אמת הכפתור הזה מחייג ל-{0}.', [href.slice(4)])
  if (href.includes('wa.me')) return t('בתרגול לא שולחים באמת. ביום אמת זה פותח וואטסאפ.')
  if (target.closest('.real-send')) return t('בתרגול לא שולחים באמת. ביום אמת זה שולח את הפרטים בוואטסאפ.')
  if (target.closest(".share-box button")) return t('בתרגול לא שולחים באמת. ביום אמת הכפתור הזה שולח את הדוח.')
  return null
}

const FORMS = {
  'when-where': WhenWhereStep,
  'other-driver': OtherDriverStep,
  'other-car': OtherCarStep,
  insurance: InsuranceStep,
  photos: PhotosStep,
  witnesses: WitnessesStep,
  description: DescriptionStep
}

export default function AccidentFlow({ accidentId, stepNumber }) {
  const [acc, setAcc] = useState(undefined) // undefined = loading, null = not found
  const [practiceMsg, setPracticeMsg] = useState('')
  const msgTimer = useRef(null)
  const accRef = useRef(null)
  const owner = accidentOwner(accidentId)
  const photos = usePhotos(owner)
  const voices = usePhotos(voiceOwner(accidentId))

  useEffect(() => {
    let alive = true
    getAccident(accidentId).then((a) => {
      if (!alive) return
      accRef.current = a || null
      setAcc(a || null)
    })
    return () => { alive = false }
  }, [accidentId])

  // Every change is saved to the phone immediately – there is no "save" button.
  const set = (changes) => {
    const updated = { ...accRef.current, ...changes }
    accRef.current = updated
    setAcc(updated)
    saveAccident(updated)
  }
  // Typing in a field removes its "filled from the scan" mark.
  const setIn = (section, field, value) => {
    const key = `${section}.${field}`
    const autoFilled = accRef.current.autoFilled?.[key] ? { ...accRef.current.autoFilled, [key]: false } : accRef.current.autoFilled
    set({ [section]: { ...accRef.current[section], [field]: value }, autoFilled })
  }
  const getAcc = () => accRef.current

  // After a scan is saved: read the text from it (on the phone) and fill empty fields.
  const { ocr, onScan, onReplace, onClear } = useScanReader({ get: getAcc, apply: set, autofill: autofillAccident })

  if (acc === undefined) return <Screen><p className="loading">{t('רגע...')}</p></Screen>
  if (acc === null) {
    return (
      <Screen withBottomBar>
        <ScreenTitle title={t('התאונה לא נמצאה')} explain={t('אולי היא נמחקה.')} />
        <BottomBar onNext={() => navigate('/')} nextLabel={t('לדף הבית')} />
      </Screen>
    )
  }

  const index = Math.min(Math.max(stepNumber, 1), STEPS.length) - 1
  const step = STEPS[index]
  const isFirst = index === 0
  const isLast = index === STEPS.length - 1
  const base = `/accident/${accidentId}`

  const next = () => {
    // On the first screen, "Next" first confirms "we are in a safe place".
    if (isFirst && !acc.safeConfirmed) {
      set({ safeConfirmed: true })
      window.scrollTo(0, 0)
      return
    }
    if (isLast && acc.practice) {
      // End of practice: delete everything and celebrate.
      deleteAccident(accidentId).then(() => replaceRoute('/practice/done'))
    } else if (isLast) {
      set({ status: 'done' })
      navigate('/history')
    } else {
      navigate(`${base}/${index + 2}`)
    }
  }
  const back = () => (isFirst ? navigate('/') : goBack())
  const remove = async () => {
    if (acc.practice) await deleteAccident(accidentId)
    else {
      await trashAccident(accidentId)
      sessionStorage.setItem('justDeleted', String(accidentId))
    }
    navigate('/history')
  }

  const Form = FORMS[step.id]
  let content
  if (step.id === 'safety') content = <SafetyStep acc={acc} set={set} />
  else if (step.id === 'summary') content = <SummaryStep acc={acc} photos={photos} voices={voices} goToStep={(n) => navigate(`${base}/${n}`)} onDelete={remove} />
  else if (Form) content = <Form acc={acc} set={set} setIn={setIn} getAcc={getAcc} owner={owner} voice={voiceOwner(accidentId)} photos={photos} onScan={onScan} onReplace={onReplace} onClear={onClear} ocr={ocr} />
  else content = <ComingSoon items={step.coming} />

  const onClickCapture = (e) => {
    if (!acc.practice) return
    const msg = practiceBlock(e.target)
    if (!msg) return
    e.preventDefault()
    e.stopPropagation()
    setPracticeMsg(msg)
    clearTimeout(msgTimer.current)
    msgTimer.current = setTimeout(() => setPracticeMsg(''), 4500)
  }

  return (
    <Screen withBottomBar>
      <div onClickCapture={onClickCapture}>
      {acc.practice && (
        <p className="practice-banner" role="note"><GraduationCap className="inline-icon" aria-hidden="true" /> {t('זה תרגול. לא מתקשרים ולא שולחים באמת, ובסוף הכול נמחק.')}</p>
      )}
      {practiceMsg && <p className="practice-toast" role="status"><GraduationCap className="inline-icon" aria-hidden="true" /> {practiceMsg}</p>}
      <button type="button" className="home-link" onClick={() => navigate('/')}>
        <House className="inline-icon" aria-hidden="true" /> {t('לדף הבית')}
      </button>
      <ProgressBar current={index + 1} total={STEPS.length} />
      <ScreenTitle title={step.title} explain={step.explain} />
      <ReadAloud key={`read-${step.id}`} text={step.id === 'safety' && !acc.safeConfirmed ? step.speak : [step.title, step.explain, step.help].join('. ')} />
      <HelpBox key={step.id} text={step.help} />
      {content}
      {step.id !== 'safety' && <AskContactForHelp acc={acc} />}
      <SavedNote />
      <BottomBar
        onBack={back}
        onNext={next}
        nextLabel={isLast ? (acc.practice ? t('לסיים את התרגול') : t('לסיים ולשמור')) : t('הבא')}
        nextVariant={isLast ? 'success' : 'primary'}
      />
      </div>
    </Screen>
  )
}
