import { t } from '../lib/i18n.js'
import { Camera, Flashlight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { detectCorners, loadOpenCv } from '../lib/scanner.js'

// The scanner's own camera, inside the app: live picture, the document's edges are
// found and drawn while aiming, and the photo is taken by itself once the
// document is held steady. A big button takes it by hand at any time.

const DETECT_EVERY_MS = 180
const STEADY_MS = 1100 // how long the document must stay still before the automatic photo
const ANALYSE_WIDTH = 640

function cornersMoved(a, b, w) {
  if (!a || !b) return Infinity
  return Math.max(...a.map((p, i) => Math.hypot(p.x - b[i].x, p.y - b[i].y))) / w
}

function polygonArea(c) {
  let s = 0
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    s += c[i].x * c[j].y - c[j].x * c[i].y
  }
  return Math.abs(s) / 2
}

export default function LiveCamera({ label, onCapture, onCancel, onUseSystemCamera }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [status, setStatus] = useState('starting') // starting | live | failed
  const [failReason, setFailReason] = useState('')
  const [cvReady, setCvReady] = useState(false)
  const [quad, setQuad] = useState(null) // corners in video pixels
  const [hint, setHint] = useState('')
  const [steady, setSteady] = useState(0) // 0..1 progress to the automatic photo
  const [torch, setTorch] = useState(null) // null = not available, else on/off
  const [videoSize, setVideoSize] = useState({ w: 16, h: 9 })
  const capturedRef = useRef(false)

  // Start the back camera at the highest resolution the phone offers.
  useEffect(() => {
    let cancelled = false
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setFailReason('unsupported')
        setStatus('failed')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } }
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        const video = videoRef.current
        video.srcObject = stream
        await video.play().catch(() => {})
        const track = stream.getVideoTracks()[0]
        try {
          await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] })
        } catch {
          // Not every phone lets the app choose the focus mode.
        }
        if (track.getCapabilities?.().torch) setTorch(false)
        setStatus('live')
      } catch (err) {
        setFailReason(err?.name === 'NotAllowedError' ? 'denied' : 'error')
        setStatus('failed')
      }
    }
    start()
    loadOpenCv().then(() => !cancelled && setCvReady(true)).catch(() => {})
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const grabFullFrame = () => {
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    return canvas
  }

  const capture = (liveCorners) => {
    if (capturedRef.current || !videoRef.current?.videoWidth) return
    capturedRef.current = true
    if (navigator.vibrate) navigator.vibrate(60)
    const canvas = grabFullFrame()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    onCapture(canvas, liveCorners || quad)
  }

  // Look for the document a few times a second and decide when it is steady.
  useEffect(() => {
    if (status !== 'live' || !cvReady) return undefined
    let alive = true
    let last = null
    let steadySince = null
    const small = document.createElement('canvas')
    let timer = null
    const loop = async () => {
      if (!alive) return
      const video = videoRef.current
      if (video?.videoWidth) {
        const { cv } = await loadOpenCv()
        const scale = ANALYSE_WIDTH / video.videoWidth
        small.width = ANALYSE_WIDTH
        small.height = Math.round(video.videoHeight * scale)
        small.getContext('2d').drawImage(video, 0, 0, small.width, small.height)
        let found = null
        try {
          found = detectCorners(cv, small)
        } catch {
          found = null
        }
        const corners = found && found.map((p) => ({ x: p.x / scale, y: p.y / scale }))
        setVideoSize({ w: video.videoWidth, h: video.videoHeight })
        setQuad(corners)
        if (!corners) {
          setHint(t('לכוון את המצלמה כך שכל המסמך ייכנס למסך, על רקע כהה'))
          steadySince = null
          setSteady(0)
        } else {
          const share = polygonArea(corners) / (video.videoWidth * video.videoHeight)
          if (share < 0.2) {
            setHint(t('להתקרב קצת למסמך'))
            steadySince = null
            setSteady(0)
          } else if (cornersMoved(corners, last, video.videoWidth) > 0.02) {
            setHint(t('יופי! עכשיו להחזיק יציב...'))
            steadySince = Date.now()
            setSteady(0)
          } else {
            const held = Date.now() - (steadySince || Date.now())
            setSteady(Math.min(1, held / STEADY_MS))
            if (held >= STEADY_MS) {
              setHint(t('מצלמים!'))
              capture(corners)
              return
            }
          }
        }
        last = corners
      }
      timer = setTimeout(loop, DETECT_EVERY_MS)
    }
    loop()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [status, cvReady])

  // The phone's camera app cannot open while this camera is still on.
  const useSystemCamera = () => {
    capturedRef.current = true
    streamRef.current?.getTracks().forEach((t) => t.stop())
    onUseSystemCamera()
  }

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch }] })
      setTorch(!torch)
    } catch {
      setTorch(null)
    }
  }

  if (status === 'failed') {
    return (
      <div className="overlay-body">
        <p className="overlay-title">{label}</p>
        <p className="field-warning">
          {failReason === 'denied'
            ? t('הטלפון לא נתן לאפליקציה להשתמש במצלמה. אפשר לאשר בהגדרות הטלפון, או לצלם עם מצלמת הטלפון.')
            : t('לא הצלחנו לפתוח את המצלמה בתוך האפליקציה. אפשר לצלם עם מצלמת הטלפון, והסורק עדיין יסדר את התמונה.')}
        </p>
        <div className="overlay-actions">
          <button type="button" className="big-action" onClick={useSystemCamera}>
            <Camera className="inline-icon" aria-hidden="true" /> {t('לצלם עם מצלמת הטלפון')}
          </button>
          <button type="button" className="big-action secondary" onClick={onCancel}>{t('ביטול')}</button>
        </div>
      </div>
    )
  }

  const points = quad && quad.map((p) => `${p.x},${p.y}`).join(' ')
  // The guide frame: the shape of a licence card, in the middle of the picture.
  const gw = videoSize.w * 0.8
  const gh = gw / 1.586
  const guide = { x: (videoSize.w - gw) / 2, y: (videoSize.h - gh) / 2, w: gw, h: gh }

  return (
    <div className="live-camera">
      <div className="live-view">
        <video ref={videoRef} playsInline muted autoPlay />
        <svg viewBox={`0 0 ${videoSize.w} ${videoSize.h}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          {!quad && (
            <rect className="live-guide" x={guide.x} y={guide.y} width={guide.w} height={guide.h} rx={videoSize.w * 0.02} />
          )}
          {quad && <polygon className={`live-quad ${steady > 0 ? 'steady' : ''}`} points={points} />}
        </svg>
        {steady > 0 && (
          <div className="live-progress" aria-hidden="true">
            <div style={{ width: `${Math.round(steady * 100)}%` }} />
          </div>
        )}
      </div>

      <div className="live-controls">
        <p className="live-label">{label}</p>
        <p className="live-hint" role="status">
          {status === 'starting' ? t('פותחים את המצלמה...') : !cvReady ? t('מכינים את הסורק... (אפשר כבר לצלם)') : hint}
        </p>
        <button type="button" className="shutter" onClick={() => capture(null)} disabled={status !== 'live'} aria-label={t('לצלם עכשיו')}>
          <span />
        </button>
        <div className="small-actions live-small">
          {torch !== null && (
            <button type="button" className="text-button" onClick={toggleTorch}>
              <Flashlight className="inline-icon" aria-hidden="true" /> {torch ? t('לכבות פנס') : t('פנס')}
            </button>
          )}
          <button type="button" className="text-button" onClick={useSystemCamera}><Camera className="inline-icon" aria-hidden="true" /> {t('מצלמת הטלפון / גלריה')}</button>
          <button type="button" className="text-button" onClick={onCancel}>{t('ביטול')}</button>
        </div>
      </div>
    </div>
  )
}
