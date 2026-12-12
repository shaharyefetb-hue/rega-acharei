import { useEffect, useRef, useState } from 'react'
import { goBack, navigate } from '../router.js'
import { BottomBar, ComingSoon, HelpBox, ProgressBar, Screen, ScreenTitle } from '../components/ui.jsx'
import { SavedNote } from '../components/fields.jsx'
import { deleteAccident, getAccident, saveAccident } from '../lib/db.js'
import { STEPS } from './steps.js'
import SafetyStep from './SafetyStep.jsx'
import SummaryStep from './SummaryStep.jsx'
import { DescriptionStep, InsuranceStep, OtherCarStep, OtherDriverStep, PhotosStep, WhenWhereStep, WitnessesStep } from './StepForms.jsx'
import { accidentOwner, usePhotos } from '../lib/photos.js'
import ReadAloud from '../components/ReadAloud.jsx'
import { voiceOwner } from '../components/VoiceNote.jsx'
import { readText } from '../lib/ocr.js'
import { autofillAccident, canReadKind } from '../lib/autofill.js'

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
  const [ocr, setOcr] = useState({})
  const onScan = async (kind, blob) => {
    if (!canReadKind(kind)) return
    setOcr((s) => ({ ...s, [kind]: { state: 'reading' } }))
    try {
      const text = await readText(blob)
      const { changes, filled } = autofillAccident(accRef.current, kind, text)
      if (filled.length) set(changes)
      setOcr((s) => ({ ...s, [kind]: filled.length ? { state: 'done', filled } : { state: 'none' } }))
    } catch (err) {
      console.warn('ocr failed', err)
      setOcr((s) => ({ ...s, [kind]: { state: 'none' } }))
    }
  }

  if (acc === undefined) return <Screen><p className="loading">רגע...</p></Screen>
  if (acc === null) {
    return (
      <Screen withBottomBar>
        <ScreenTitle title="התאונה לא נמצאה" explain="אולי היא נמחקה." />
        <BottomBar onNext={() => navigate('/')} nextLabel="לדף הבית" />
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
    if (isLast) {
      set({ status: 'done' })
      navigate('/history')
    } else {
      navigate(`${base}/${index + 2}`)
    }
  }
  const back = () => (isFirst ? navigate('/') : goBack())
  const remove = async () => {
    await deleteAccident(accidentId)
    navigate('/history')
  }

  const Form = FORMS[step.id]
  let content
  if (step.id === 'safety') content = <SafetyStep acc={acc} set={set} />
  else if (step.id === 'summary') content = <SummaryStep acc={acc} photos={photos} voices={voices} goToStep={(n) => navigate(`${base}/${n}`)} onDelete={remove} />
  else if (Form) content = <Form acc={acc} set={set} setIn={setIn} getAcc={getAcc} owner={owner} voice={voiceOwner(accidentId)} photos={photos} onScan={onScan} ocr={ocr} />
  else content = <ComingSoon items={step.coming} />

  return (
    <Screen withBottomBar>
      <button type="button" className="home-link" onClick={() => navigate('/')}>
        <span aria-hidden="true">🏠</span> לדף הבית
      </button>
      <ProgressBar current={index + 1} total={STEPS.length} />
      <ScreenTitle title={step.title} explain={step.explain} />
      <ReadAloud key={`read-${step.id}`} text={step.id === 'safety' && !acc.safeConfirmed ? step.speak : [step.title, step.explain, step.help].join('. ')} />
      <HelpBox key={step.id} text={step.help} />
      {content}
      <SavedNote />
      <BottomBar
        onBack={back}
        onNext={next}
        nextLabel={isLast ? 'סיום' : 'הבא'}
        nextVariant={isLast ? 'success' : 'primary'}
      />
    </Screen>
  )
}
