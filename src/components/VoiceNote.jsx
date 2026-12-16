import { t } from '../lib/i18n.js'
import { Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { addPhoto, deletePhoto, usePhotos, usePhotoUrls } from '../lib/photos.js'

// Record a short voice message instead of typing. Saved on the phone only.
// Recordings live in the same storage as photos, under their own "owner",
// so they never show up among the photos or in the PDF.

const MAX_SECONDS = 180

export const voiceOwner = (accidentId) => `acc:${accidentId}:voice`

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const type of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']) {
    if (MediaRecorder.isTypeSupported?.(type)) return type
  }
  return ''
}

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function VoiceNote({ owner, kind, label = t('להקליט בקול') }) {
  const all = usePhotos(owner)
  const recordings = all.filter((r) => r.kind === kind)
  const urls = usePhotoUrls(recordings)
  const [state, setState] = useState('idle') // idle | recording | denied | unsupported
  const [seconds, setSeconds] = useState(0)
  const recRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => () => stop(true), [])

  const start = async () => {
    const mime = pickMime()
    if (mime === null || !navigator.mediaDevices?.getUserMedia) {
      setState('unsupported')
      return
    }
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setState('denied')
      return
    }
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
    const chunks = []
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop())
      if (rec.discard || chunks.length === 0) return
      const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' })
      await addPhoto(owner, kind, blob)
    }
    rec.start()
    recRef.current = rec
    setSeconds(0)
    setState('recording')
    const started = Date.now()
    timerRef.current = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000)
      setSeconds(s)
      if (s >= MAX_SECONDS) stop()
    }, 250)
  }

  function stop(discard = false) {
    clearInterval(timerRef.current)
    const rec = recRef.current
    recRef.current = null
    if (rec && rec.state !== 'inactive') {
      rec.discard = discard
      rec.stop()
    }
    setState((s) => (s === 'recording' ? 'idle' : s))
  }

  return (
    <div className="voice-note">
      {recordings.map((r, n) => (
        <div className="voice-item" key={r.id}>
          <span className="voice-label"><Mic className="inline-icon" aria-hidden="true" /> {t('הקלטה {0}', [n + 1])}</span>
          <audio controls preload="metadata" src={urls[r.id]} />
          <button type="button" className="text-button danger" onClick={() => deletePhoto(r.id)}>{t('למחוק')}</button>
        </div>
      ))}

      {state === 'recording' ? (
        <button type="button" className="big-action recording" onClick={() => stop()}>
          <span className="rec-dot" aria-hidden="true" /> {t('מקליטים... {0}. ללחוץ כדי לסיים', [clock(seconds)])}
        </button>
      ) : (
        <button type="button" className="big-action secondary" onClick={start}>
          <Mic className="inline-icon" aria-hidden="true" /> {recordings.length ? t('להקליט עוד') : label}
        </button>
      )}
      {state === 'denied' && (
        <p className="field-warning">{t('הטלפון לא נתן גישה למיקרופון. אפשר לאשר בהגדרות הטלפון, או פשוט לכתוב.')}</p>
      )}
      {state === 'unsupported' && <p className="field-warning">{t('בטלפון הזה אי אפשר להקליט מהאפליקציה. אפשר לכתוב.')}</p>}
    </div>
  )
}
