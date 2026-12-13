import { ensureDeviceId, deviceDescription } from './device.js'
import { APP_VERSION } from './update.js'

// Feedback goes to the project owner's Google Form (answers land in their Google Sheet).
// To connect a form: fill FORM_ID and the entry numbers below (see FEEDBACK-SETUP.md).
// Until then, feedback is kept on the phone and sent once a form is connected.
export const FEEDBACK_FORM = {
  formId: '',
  entries: {
    ease: '', // how easy (1–5)
    hard: '', // where it was hard
    improve: '', // what would make it better
    recommend: '', // would recommend
    email: '',
    deviceId: '',
    device: '',
    version: '',
    context: '' // after practice / after a real accident / from settings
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
