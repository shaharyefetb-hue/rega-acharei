import { t } from '../lib/i18n.js'
import { useEffect, useRef, useState } from 'react'

// Shows the photo with 4 big round handles that can be dragged
// onto the document's corners. Coordinates are in the image's own pixels.
export default function CornerEditor({ imageUrl, width, height, corners, onChange }) {
  const boxRef = useRef(null)
  const [scale, setScale] = useState(1)
  const dragging = useRef(null)

  useEffect(() => {
    const update = () => {
      if (boxRef.current) setScale(boxRef.current.clientWidth / width)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [width])

  const toImage = (e) => {
    const rect = boxRef.current.getBoundingClientRect()
    const x = Math.min(Math.max((e.clientX - rect.left) / scale, 0), width)
    const y = Math.min(Math.max((e.clientY - rect.top) / scale, 0), height)
    return { x, y }
  }

  const onDown = (index) => (e) => {
    e.preventDefault()
    dragging.current = index
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e) => {
    if (dragging.current === null) return
    const next = corners.map((c, i) => (i === dragging.current ? toImage(e) : c))
    onChange(next)
  }
  const onUp = () => {
    dragging.current = null
  }

  const points = corners.map((c) => `${c.x * scale},${c.y * scale}`).join(' ')

  return (
    <div className="corner-editor" ref={boxRef} style={{ aspectRatio: `${width} / ${height}` }}>
      <img src={imageUrl} alt={t('התמונה שצולמה')} draggable={false} />
      <svg className="corner-lines" width="100%" height="100%">
        <polygon points={points} />
      </svg>
      {corners.map((c, i) => (
        <button
          key={i}
          type="button"
          className="corner-handle"
          aria-label={t('פינה {0}', [i + 1])}
          style={{ left: c.x * scale, top: c.y * scale }}
          onPointerDown={onDown(i)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      ))}
    </div>
  )
}
