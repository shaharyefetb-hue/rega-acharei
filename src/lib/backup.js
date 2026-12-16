import { t } from './i18n.js'
import { db } from './db.js'

// Backup = one file with everything (accidents, my details, photos, recordings).
// Useful when changing phones. The file stays with the user – nothing is uploaded.

const APP = 'rega-acharei'

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

async function dataUrlToBlob(url) {
  return (await fetch(url)).blob()
}

export async function exportBackup() {
  const [accidents, profile, photos] = await Promise.all([db.accidents.toArray().then((list) => list.filter((a) => !a.deletedAt)), db.profile.toArray(), db.photos.toArray()])
  const files = []
  for (const p of photos) {
    files.push({ owner: p.owner, kind: p.kind, createdAt: p.createdAt, data: await blobToDataUrl(p.blob) })
  }
  const data = { app: APP, version: 1, exportedAt: new Date().toISOString(), accidents, profile, photos: files }
  return new Blob([JSON.stringify(data)], { type: 'application/json' })
}

export function backupFileName() {
  return t('גיבוי-רגע-אחרי-{0}.json', [new Date().toISOString().slice(0, 10)])
}

// Adds the accidents from the file (never deletes anything on this phone).
// "My details" are taken from the file only where this phone has nothing yet.
export async function importBackup(file) {
  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('not-backup')
  }
  if (!data || data.app !== APP || !Array.isArray(data.accidents)) throw new Error('not-backup')

  const photoBlobs = []
  for (const p of data.photos || []) photoBlobs.push({ ...p, blob: await dataUrlToBlob(p.data) })

  let added = 0
  await db.transaction('rw', db.accidents, db.profile, db.photos, async () => {
    const idMap = {}
    for (const acc of data.accidents) {
      const { id: oldId, ...rest } = acc
      idMap[oldId] = await db.accidents.add(rest)
      added++
    }
    for (const p of photoBlobs) {
      let owner = p.owner
      const m = /^acc:(\d+)(:voice)?$/.exec(owner)
      if (m) {
        if (!idMap[m[1]]) continue
        owner = `acc:${idMap[m[1]]}${m[2] || ''}`
      } else if (owner === 'me') {
        const has = await db.photos.where('[owner+kind]').equals(['me', p.kind]).count()
        if (has) continue
      }
      await db.photos.add({ owner, kind: p.kind, blob: p.blob, createdAt: p.createdAt || Date.now() })
    }
    const incoming = (data.profile || []).find((p) => p.id === 'me')
    if (incoming) {
      const current = (await db.profile.get('me')) || { id: 'me' }
      const merged = { ...current }
      for (const [k, v] of Object.entries(incoming)) if (v && !current[k]) merged[k] = v
      await db.profile.put(merged)
    }
  })
  return { accidents: added }
}
