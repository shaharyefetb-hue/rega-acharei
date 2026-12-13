import { createWorker } from 'tesseract.js'
import { canvasToBlob, loadImage } from './photos.js'

// Reads text from a scanned document, fully on the phone (Tesseract, Hebrew + English).
// The engine and the language models are shipped with the app (public/ocr), so it works offline.

// Tiny WebAssembly program that only validates if the browser supports SIMD (fast engine).
const SIMD_TEST = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])

function hasSimd() {
  try {
    return WebAssembly.validate(SIMD_TEST)
  } catch {
    return false
  }
}

let workerPromise = null

function getWorker() {
  if (!workerPromise) {
    const base = new URL('ocr/', document.baseURI).href
    workerPromise = createWorker(['heb', 'eng'], 1, {
      workerPath: `${base}worker.min.js`,
      corePath: `${base}${hasSimd() ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'}`,
      langPath: base,
      gzip: true,
      cacheMethod: 'none' // the app's offline cache already keeps the model
    })
      .then(async (worker) => {
        await worker.setParameters({ preserve_interword_spaces: '1' })
        return worker
      })
      .catch((err) => {
        workerPromise = null
        throw err
      })
  }
  return workerPromise
}

// A card is small, so its text is often too small for OCR: bring the long side to
// ~2200px (up or down) and turn it grey with stretched contrast.
function toGrey(img) {
  const scale = 2200 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round((img.naturalWidth || img.width) * scale)
  canvas.height = Math.round((img.naturalHeight || img.height) * scale)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const px = data.data
  const grey = new Uint8ClampedArray(canvas.width * canvas.height)
  let lo = 255
  let hi = 0
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    const g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
    grey[j] = g
    if (g < lo) lo = g
    if (g > hi) hi = g
  }
  const range = Math.max(1, hi - lo)
  for (let j = 0; j < grey.length; j++) grey[j] = ((grey[j] - lo) * 255) / range
  return { canvas, ctx, data, grey }
}

function paint({ canvas, ctx, data }, values) {
  const px = data.data
  for (let i = 0, j = 0; i < px.length; i += 4, j++) px[i] = px[i + 1] = px[i + 2] = values[j]
  ctx.putImageData(data, 0, 0)
  return canvas
}

// Black text on white: each pixel is compared with the average around it, so
// background patterns, colour stripes and uneven light disappear.
function binarize({ canvas, grey }) {
  const w = canvas.width
  const h = canvas.height
  const integral = new Float64Array((w + 1) * (h + 1))
  for (let y = 1; y <= h; y++) {
    let row = 0
    for (let x = 1; x <= w; x++) {
      row += grey[(y - 1) * w + (x - 1)]
      integral[y * (w + 1) + x] = integral[(y - 1) * (w + 1) + x] + row
    }
  }
  const r = Math.max(8, Math.round(w / 60))
  const out = new Uint8ClampedArray(w * h)
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r)
    const y1 = Math.min(h, y + r + 1)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r)
      const x1 = Math.min(w, x + r + 1)
      const sum = integral[y1 * (w + 1) + x1] - integral[y0 * (w + 1) + x1] - integral[y1 * (w + 1) + x0] + integral[y0 * (w + 1) + x0]
      const mean = sum / ((x1 - x0) * (y1 - y0))
      out[y * w + x] = grey[y * w + x] < mean * 0.86 ? 0 : 255
    }
  }
  return out
}

// Jobs run one after another (one engine, small phone memory).
let queue = Promise.resolve()

// One reading: the text, plus every word with its position on the card
// (used to read numbered fields like "5." by where they are, not only by text order).
async function recognize(worker, blob) {
  const { data } = await worker.recognize(blob, {}, { text: true, blocks: true })
  const words = []
  for (const b of data.blocks || []) {
    for (const p of b.paragraphs || []) {
      for (const l of p.lines || []) {
        for (const w of l.words || []) {
          if (w.text && w.text.trim()) words.push({ text: w.text.trim(), conf: w.confidence, ...w.bbox })
        }
      }
    }
  }
  return { text: data.text || '', words }
}

// Reads the document twice – as a grey photo and as clean black-and-white.
// Returns { text, passes }: all text together, and each reading's words with positions.
export function readDocument(blob) {
  const job = queue.then(async () => {
    const worker = await getWorker()
    const img = await loadImage(blob)
    const base = toGrey(img)
    const bw = binarize(base)
    const first = await recognize(worker, await canvasToBlob(paint(base, base.grey), 0.92))
    const second = await recognize(worker, await canvasToBlob(paint(base, bw), 0.92))
    const doc = {
      text: `${first.text}\n${second.text}`,
      passes: [first, second].map((p) => ({ words: p.words, width: base.canvas.width, height: base.canvas.height }))
    }
    // For troubleshooting only: keeps the last reading in memory when switched on by hand.
    if (localStorage.getItem('ocrDebug')) window.__ocrDoc = doc
    return doc
  })
  queue = job.catch(() => {})
  return job
}
