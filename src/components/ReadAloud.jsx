import { Square, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'

// "Read it to me" – the phone reads the instructions aloud in Hebrew.
// Helpful when hands are shaking or it is hard to read in the sun.

function hebrewVoice() {
  const voices = window.speechSynthesis.getVoices()
  return voices.find((v) => /^(he|iw)/i.test(v.lang)) || null
}

export default function ReadAloud({ text }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [speaking, setSpeaking] = useState(false)
  const [noVoice, setNoVoice] = useState(false)

  useEffect(() => () => supported && window.speechSynthesis.cancel(), [text])

  if (!supported || !text) return null

  const toggle = () => {
    const synth = window.speechSynthesis
    if (speaking) {
      synth.cancel()
      setSpeaking(false)
      return
    }
    const voice = hebrewVoice()
    if (!voice && synth.getVoices().length > 0) {
      setNoVoice(true)
      return
    }
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'he-IL'
    if (voice) u.voice = voice
    u.rate = 0.9
    u.onend = u.onerror = () => setSpeaking(false)
    synth.cancel()
    synth.speak(u)
    setSpeaking(true)
  }

  return (
    <>
      <button type="button" className="read-aloud" onClick={toggle} aria-pressed={speaking}>
        {speaking ? <Square className="inline-icon" aria-hidden="true" /> : <Volume2 className="inline-icon" aria-hidden="true" />} {speaking ? 'להפסיק להקריא' : 'להקריא לי'}
      </button>
      {noVoice && <p className="field-hint">בטלפון הזה לא מותקן קול בעברית, ולכן אי אפשר להקריא.</p>}
    </>
  )
}
