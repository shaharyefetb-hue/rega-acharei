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
  const setIn = (section, field, value) => set({ [section]: { ...accRef.current[section], [field]: value } })
  const getAcc = () => accRef.current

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
  if (step.id === 'safety') content = <SafetyStep answer={acc.injured} onAnswer={(v) => set({ injured: v })} />
  else if (step.id === 'summary') content = <SummaryStep acc={acc} photos={photos} goToStep={(n) => navigate(`${base}/${n}`)} onDelete={remove} />
  else if (Form) content = <Form acc={acc} set={set} setIn={setIn} getAcc={getAcc} owner={owner} photos={photos} />
  else content = <ComingSoon items={step.coming} />

  return (
    <Screen withBottomBar>
      <button type="button" className="home-link" onClick={() => navigate('/')}>
        <span aria-hidden="true">🏠</span> לדף הבית
      </button>
      <ProgressBar current={index + 1} total={STEPS.length} />
      <ScreenTitle title={step.title} explain={step.explain} />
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
