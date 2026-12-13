import Dexie from 'dexie'

// Everything is stored only on this phone (IndexedDB). Nothing is sent anywhere.
export const db = new Dexie('rega-acharei')
db.version(1).stores({
  accidents: '++id, updatedAt, status',
  profile: 'id'
})
// Version 2 adds photos and scans. `owner` is "acc:<id>" for an accident or "me" for my details.
db.version(2).stores({
  accidents: '++id, updatedAt, status',
  profile: 'id',
  photos: '++id, owner, [owner+kind]'
})

// Ask the browser not to clear our data when the phone is low on space.
export async function requestPersistentStorage() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist()
  } catch {
    // Not supported – the app still works.
  }
}

function nowLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16) // "YYYY-MM-DDTHH:mm" for <input type="datetime-local">
}

export function emptyAccident() {
  const now = Date.now()
  return {
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    injured: null,
    when: nowLocal(),
    place: '',
    placeNotes: '',
    driver: { name: '', nameEn: '', idNumber: '', license: '', phone: '', address: '' },
    car: { plate: '', make: '', model: '', color: '', driverIsOwner: null, ownerName: '', ownerId: '', ownerPhone: '' },
    insurance: { company: '', policy: '', agentName: '', agentPhone: '' },
    coords: null, // { lat, lng, accuracy, at }
    witnesses: [],
    description: '',
    otherSaid: ''
  }
}

// practice = a sample accident for learning the app; never offered as a real one.
export async function createAccident({ practice = false } = {}) {
  return db.accidents.add({ ...emptyAccident(), practice })
}

export async function getAccident(id) {
  return db.accidents.get(id)
}

export async function saveAccident(accident) {
  await db.accidents.put({ ...accident, updatedAt: Date.now() })
}

// Accidents in the trash (deleted in the last day, can still be brought back) are left out.
export async function listAccidents() {
  return (await db.accidents.orderBy('updatedAt').reverse().toArray()).filter((a) => !a.deletedAt)
}

// "Delete" = move to the trash for a day, so it can be brought back ("להחזיר").
export async function trashAccident(id) {
  await db.accidents.update(id, { deletedAt: Date.now() })
}

export async function restoreAccident(id) {
  const a = await db.accidents.get(id)
  if (!a) return
  delete a.deletedAt
  await db.accidents.put(a)
}

// Really deletes what has been in the trash for more than a day.
export async function emptyOldTrash() {
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000
  const old = (await db.accidents.toArray()).filter((a) => a.deletedAt && a.deletedAt < dayAgo)
  for (const a of old) await deleteAccident(a.id)
}

export async function deleteAccident(id) {
  await db.transaction('rw', db.accidents, db.photos, async () => {
    await db.photos.where('owner').anyOf(`acc:${id}`, `acc:${id}:voice`).delete()
    await db.accidents.delete(id)
  })
}

// An unfinished accident from the last 12 hours, to offer "continue where you stopped".
export async function findRecentDraft() {
  const since = Date.now() - 12 * 60 * 60 * 1000
  const all = await db.accidents.where('updatedAt').above(since).reverse().toArray()
  return all.find((a) => a.status === 'draft' && !a.practice && !a.deletedAt) || null
}

export function emptyProfile() {
  return {
    id: 'me',
    name: '', nameEn: '', idNumber: '', phone: '', license: '', email: '',
    plate: '', makeModel: '', color: '',
    insuranceCompany: '', policy: '', agentName: '', agentPhone: ''
  }
}

export async function getProfile() {
  return (await db.profile.get('me')) || emptyProfile()
}

export async function saveProfile(profile) {
  await db.profile.put({ ...profile, id: 'me' })
}
