import { useState } from 'react'
import { goBack, navigate } from '../router.js'
import { BottomBar, ComingSoon, HelpBox, ProgressBar, Screen, ScreenTitle } from '../components/ui.jsx'
import { STEPS } from './steps.js'
import SafetyStep from './SafetyStep.jsx'

export default function AccidentFlow({ stepNumber }) {
  // Kept in memory for now; stage 2 saves everything to the phone automatically.
  const [injured, setInjured] = useState(null)

  const index = Math.min(Math.max(stepNumber, 1), STEPS.length) - 1
  const step = STEPS[index]
  const isFirst = index === 0
  const isLast = index === STEPS.length - 1

  const next = () => navigate(isLast ? '/' : `/accident/${index + 2}`)
  const back = () => (isFirst ? navigate('/') : goBack())

  return (
    <Screen withBottomBar>
      <button type="button" className="home-link" onClick={() => navigate('/')}>
        <span aria-hidden="true">🏠</span> לדף הבית
      </button>
      <ProgressBar current={index + 1} total={STEPS.length} />
      <ScreenTitle title={step.title} explain={step.explain} />
      <HelpBox key={step.id} text={step.help} />

      {step.id === 'safety' ? (
        <SafetyStep answer={injured} onAnswer={setInjured} />
      ) : (
        <ComingSoon items={step.coming} />
      )}

      <BottomBar
        onBack={back}
        onNext={next}
        nextLabel={isLast ? 'סיום' : 'הבא'}
        nextVariant={isLast ? 'success' : 'primary'}
      />
    </Screen>
  )
}
