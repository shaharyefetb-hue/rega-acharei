import { useEffect, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db.js'

export const accidentOwner = (id) => `acc:${id}`
export const MY_OWNER = 'me'

// Add a photo. With `replace`, older photos of the same kind are removed (one scan per document side).
export async function addPhoto(owner, kind, blob, { replace = false } = {}) {
  await db.transaction('rw', db.photos, async () => {
    if (replace) await db.photos.where('[owner+kind]').equals([owner, kind]).delete()
    await db.photos.add({ owner, kind, blob, createdAt: Date.now() })
  })
}

export async function deletePhoto(id) {
  await db.photos.delete(id)
}

// Live list of an owner's photos; updates by itself after every add / delete.
export function usePhotos(owner) {
  const photos = useLiveQuery(() => db.photos.where('owner').equals(owner).sortBy('createdAt'), [owner])
  return photos || []
}

// Object URLs for showing blobs as <img>, released automatically.
export function usePhotoUrls(photos) {
  const urls = useMemo(() => {
    const map = {}
    for (const p of photos) map[p.id] = URL.createObjectURL(p.blob)
    return map
  }, [photos])
  useEffect(() => () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)), [urls])
  return urls
}

// ---------- image helpers ----------

export function loadImage(fileOrBlob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fileOrBlob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image load failed'))
    }
    img.src = url
  })
}

// Draw an image into a canvas no larger than `maxSide` (keeps the phone's memory safe).
export function imageToCanvas(img, maxSide) {
  const w = img.naturalWidth || img.width
  const h = img.naturalHeight || img.height
  const scale = Math.min(1, maxSide / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

export function canvasToBlob(canvas, quality = 0.88) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

export function rotateCanvas(canvas) {
  const out = document.createElement('canvas')
  out.width = canvas.height
  out.height = canvas.width
  const ctx = out.getContext('2d')
  ctx.translate(out.width, 0)
  ctx.rotate(Math.PI / 2)
  ctx.drawImage(canvas, 0, 0)
  return out
}

// A regular photo (damage, scene): shrink to a sensible size and save as JPEG.
export async function compressPhoto(file, maxSide = 1600) {
  const img = await loadImage(file)
  return canvasToBlob(imageToCanvas(img, maxSide), 0.85)
}
