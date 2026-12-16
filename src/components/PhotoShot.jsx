import { t } from '../lib/i18n.js'
import { Camera, CircleCheck } from 'lucide-react'
import { useRef, useState } from 'react'
import { addPhoto, compressPhoto, deletePhoto, usePhotoUrls } from '../lib/photos.js'
import { OcrNote } from './fields.jsx'

// One guided photo task ("the damage on the other car"). Can hold several photos.
export default function PhotoShot({ owner, kind, label, hint, icon: Icon = Camera, photos, onAdded, onReplace, onClear, ocrStatus }) {
  const mine = photos.filter((p) => p.kind === kind)
  const urls = usePhotoUrls(mine)
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const done = mine.length > 0

  const take = () => {
    if (inputRef.current) {
      inputRef.current.value = ''
      inputRef.current.click()
    }
  }

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    setBusy(true)
    try {
      const blob = await compressPhoto(file)
      await addPhoto(owner, kind, blob)
      if (onAdded) onAdded(kind, blob)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`shot ${done ? 'done' : ''}`}>
      <input ref={inputRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <div className="shot-head">
        <span className={`shot-icon${done ? ' ok' : ''}`} aria-hidden="true">{done ? <CircleCheck /> : <Icon />}</span>
        <span className="shot-text">
          <span className="shot-label">{label}</span>
          {hint && <span className="shot-hint">{hint}</span>}
        </span>
      </div>

      {mine.length > 0 && (
        <div className="thumbs">
          {mine.map((p) => (
            <div className="thumb" key={p.id}>
              <img src={urls[p.id]} alt={label} />
              <button type="button" className="thumb-remove" aria-label={t('למחוק את התמונה')} onClick={() => deletePhoto(p.id)}>✕</button>
            </div>
          ))}
        </div>
      )}

      {done && <OcrNote status={ocrStatus} onReplace={onReplace && (() => onReplace(kind))} onClear={onClear && (() => onClear(kind))} />}
      <button type="button" className={done ? 'shot-button more' : 'shot-button'} onClick={take} disabled={busy}>
        {busy ? t('שומרים...') : done ? t('＋ לצלם עוד') : <><Camera className="inline-icon" aria-hidden="true" /> {t('לצלם')}</>}
      </button>
    </div>
  )
}
