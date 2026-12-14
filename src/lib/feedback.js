import { ensureDeviceId, deviceDescription } from './device.js'
import { APP_VERSION } from './update.js'

// Feedback goes to the project owner's Google Form (answers land in their Google Sheet).
// Form: "רגע אחרי – חוות דעת" in the app's own Google account (rega.acharei.app).
// If the phone is offline, feedback waits on the phone and is sent next time.
export const FEEDBACK_FORM = {
  formId: '1FAIpQLSebiA3EcC1qf25gGNAC041EH6k_sBEPfpqZi71bAZ0NMxdJVQ',
  entries: {
    ease: '47559087', // how easy (1–5)
    hard: '225613955', // where it was hard
    improve: '1895747788', // what would make it better
    recommend: '1381419670', // would recommend
    email: '1375226216',
    deviceId: '801510535',
    device: '1368657573',
    version: '533346606',
    context: '1560452959' // after practice / after a real accident / from settings
  }
}

const QUEUE_KEY = 'feedbackQueue'
const isConnected = () => !!FEEDBACK_FORM.formId && Object.values(FEEDBACK_FORM.entries).every(Boolean)

function readQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]')
  } catch {
    return []
  }
}

async function post(answer) {
  const body = new URLSearchParams()
  for (const [key, entry] of Object.entries(FEEDBACK_FORM.entries)) body.append(`entry.${entry}`, answer[key] ?? '')
  // Google Forms accepts this kind of post; the answer can't be read back ("no-cors"), only sent.
  await fetch(`https://docs.google.com/forms/d/e/${FEEDBACK_FORM.formId}/formResponse`, { method: 'POST', mode: 'no-cors', body })
}

// Sends everything waiting on the phone (no internet / no form yet → it waits for next time).
export async function flushFeedback() {
  if (!isConnected() || !navigator.onLine) return
  const queue = readQueue()
  const left = []
  for (const answer of queue) {
    try {
      await post(answer)
    } catch {
      left.push(answer)
    }
  }
  localStorage.setItem(QUEUE_KEY, JSON.stringify(left))
}

export async function sendFeedback(answers, { email, context }) {
  const answer = {
    ...answers,
    email: email || '',
    deviceId: ensureDeviceId(),
    device: deviceDescription(),
    version: APP_VERSION,
    context
  }
  localStorage.setItem(QUEUE_KEY, JSON.stringify([...readQueue(), answer]))
  localStorage.setItem('feedbackGivenAt', String(Date.now()))
  await flushFeedback()
}

// After practice / an accident we ask at most once a month (Settings always works).
export function shouldAskFeedback() {
  const last = Number(localStorage.getItem('feedbackGivenAt') || 0)
  return Date.now() - last > 30 * 24 * 60 * 60 * 1000
}
