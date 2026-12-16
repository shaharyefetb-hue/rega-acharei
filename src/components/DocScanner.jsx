import { t } from '../lib/i18n.js'
import { Camera, CircleCheck, Crop, RotateCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import CornerEditor from './CornerEditor.jsx'
import { OcrNote } from './fields.jsx'
import LiveCamera from './LiveCamera.jsx'
import { addPhoto, canvasToBlob, deletePhoto, imageToCanvas, loadImage, rotateCanvas, usePhotoUrls } from '../lib/photos.js'
import { checkQuality, defaultCorners, detectCorners, loadOpenCv, warpAndEnhance } from '../lib/scanner.js'

// Scan one side of a document: take a photo → the app finds the edges, straightens
// and sharpens it → "clear – save" / "take again" / "fix the frame" / "rotate".
export default function DocScanner({ owner, kind, label, photos, onSaved, onReplace, onClear, ocrStatus }) {
  const saved = photos.filter((p) => p.kind === kind)
  const urls = usePhotoUrls(saved)
  const inputRef = useRef(null)
  const [stage, setStage] = useState('idle') // idle | camera | working | review | adjust
  const [work, setWork] = useState(null) // { source, result, corners, warnings, cvOk }
  const [previewUrl, setPreviewUrl] = useState(null)

  // Keep a URL for the current preview canvas.
  useEffect(() => {
    const canvas = stage === 'adjust' ? work?.source : work?.result
    if (!canvas) return undefined
    let url = null
    canvas.toBlob((b) => {
      url = URL.createObjectURL(b)
      setPreviewUrl(url)
    }, 'image/jpeg', 0.9)
    return () => url && URL.revokeObjectURL(url)
  }, [work, stage])

  const close = () => {
    setStage('idle')
    setWork(null)
    setPreviewUrl(null)
  }

  // The scanner's own live camera opens first; the phone's camera app is the fallback.
  const takePhoto = () => setStage('camera')
  const useSystemCamera = () => {
    setStage('idle')
    if (inputRef.current) {
      inputRef.current.value = ''
      inputRef.current.click()
    }
  }

  // Find the edges (or use the ones found live), straighten and sharpen.
  const process = async (source, liveCorners) => {
    setStage('working')
    try {
      const { cv } = await loadOpenCv()
      const corners = detectCorners(cv, source) || liveCorners || null
      const quality = checkQuality(cv, source)
      const result = corners ? warpAndEnhance(cv, source, corners, 2200) : source
      setWork({ source, result, corners: corners || defaultCorners(source.width, source.height), found: !!corners, quality, cvOk: true })
    } catch (err) {
      // Scanner could not run – keep the plain photo, it is still useful.
      console.warn('scanner failed', err)
      setWork({
        source, result: source, corners: defaultCorners(source.width, source.height), found: false, quality: null,
        cvOk: false, cvError: String(err?.message || err).slice(0, 80)
      })
    }
    setStage('review')
  }

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    setStage('working')
    let source
    try {
      source = imageToCanvas(await loadImage(file), 3000)
    } catch {
      close() // The file could not be read as an image.
      return
    }
    await process(source, null)
  }

  const save = async () => {
    const blob = await canvasToBlob(work.result, 0.88)
    await addPhoto(owner, kind, blob, { replace: true })
    close()
    if (onSaved) onSaved(kind, blob) // read the details from the scan, in the background
  }

  const rotate = () => setWork({ ...work, result: rotateCanvas(work.result) })

  const applyCorners = async () => {
    const { cv } = await loadOpenCv()
    setWork({ ...work, result: warpAndEnhance(cv, work.source, work.corners), found: true })
    setStage('review')
  }

  const keepOriginal = () => {
    setWork({ ...work, result: work.source })
    setStage('review')
  }

  return (
    <div className="scan-item">
      {/* No capture attribute: the phone offers both its camera and the gallery. */}
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={onFile} />

      {saved.length === 0 ? (
        <button type="button" className="scan-button" onClick={takePhoto}>
          <Camera className="scan-icon" aria-hidden="true" />
          <span>{label}</span>
        </button>
      ) : (
        <div className="scan-done">
          <img src={urls[saved[0].id]} alt={label} />
          <div className="scan-done-text">
            <span className="scan-done-label"><CircleCheck className="inline-icon" aria-hidden="true" /> {label}</span>
            <button type="button" className="text-button" onClick={takePhoto}>{t('לצלם שוב')}</button>
            <button type="button" className="text-button danger" onClick={() => deletePhoto(saved[0].id)}>{t('למחוק')}</button>
          </div>
        </div>
      )}
      {saved.length > 0 && <OcrNote status={ocrStatus} onReplace={onReplace && (() => onReplace(kind))} onClear={onClear && (() => onClear(kind))} />}

      {stage !== 'idle' && (
        <div className="overlay" role="dialog" aria-label={label}>
          {stage === 'camera' && (
            <LiveCamera
              label={label}
              onCapture={(canvas, corners) => process(canvas, corners)}
              onCancel={close}
              onUseSystemCamera={useSystemCamera}
            />
          )}

          {stage === 'working' && (
            <div className="overlay-center">
              <div className="spinner" aria-hidden="true" />
              <p className="overlay-title">{t('רגע, מסדרים את התמונה...')}</p>
              <p className="overlay-note">{t('בפעם הראשונה זה לוקח כמה שניות.')}</p>
            </div>
          )}

          {stage === 'review' && work && (
            <div className="overlay-body">
              <p className="overlay-title">{label}</p>
              <p className="overlay-question">{t('התמונה ברורה? אפשר לקרוא את כל מה שכתוב?')}</p>
              {previewUrl && <img className="scan-preview" src={previewUrl} alt={t('התוצאה')} />}
              {!work.found && work.cvOk && (
                <p className="field-warning">{t('לא הצלחנו למצוא את שולי המסמך. אפשר ללחוץ "לתקן את המסגרת" או לצלם שוב.')}</p>
              )}
              {!work.cvOk && (
                <p className="field-warning">{t('הסורק לא הצליח לפעול בטלפון הזה ({0}). התמונה נשמרה כמו שהיא.', [work.cvError])}</p>
              )}
              {work.quality?.blurry && <p className="field-warning">{t('התמונה קצת מטושטשת. כדאי לצלם שוב ולהחזיק את הטלפון יציב.')}</p>}
              {work.quality?.dark && <p className="field-warning">{t('התמונה חשוכה. כדאי לצלם במקום מואר יותר.')}</p>}
              <div className="overlay-actions">
                <button type="button" className="big-action success" onClick={save}>
                  <CircleCheck className="inline-icon" aria-hidden="true" /> {t('ברור, לשמור')}
                </button>
                <button type="button" className="big-action secondary" onClick={takePhoto}>
                  <Camera className="inline-icon" aria-hidden="true" /> {t('לצלם שוב')}
                </button>
                <div className="small-actions">
                  <button type="button" className="text-button" onClick={() => setStage('adjust')}>
                    <Crop className="inline-icon" aria-hidden="true" /> {t('לתקן את המסגרת')}
                  </button>
                  <button type="button" className="text-button" onClick={rotate}>
                    <RotateCw className="inline-icon" aria-hidden="true" /> {t('לסובב')}
                  </button>
                  <button type="button" className="text-button" onClick={close}>{t('ביטול')}</button>
                </div>
              </div>
            </div>
          )}

          {stage === 'adjust' && work && (
            <div className="overlay-body">
              <p className="overlay-title">{t('לגרור את 4 העיגולים לפינות של המסמך')}</p>
              {previewUrl && (
                <CornerEditor
                  imageUrl={previewUrl}
                  width={work.source.width}
                  height={work.source.height}
                  corners={work.corners}
                  onChange={(corners) => setWork({ ...work, corners })}
                />
              )}
              <div className="overlay-actions">
                <button type="button" className="big-action success" onClick={applyCorners} disabled={!work.cvOk}>
                  <Crop className="inline-icon" aria-hidden="true" /> {t('לחתוך לפי המסגרת')}
                </button>
                <button type="button" className="big-action secondary" onClick={keepOriginal}>
                  {t('לשמור בלי חיתוך')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
