import { createWorker } from 'tesseract.js'
import { canvasToBlob, imageToCanvas, loadImage } from './photos.js'

// Reads text from a scanned document, fully on the phone (Tesseract, Hebrew model).
// The engine and the Hebrew model are shipped with the app (public/ocr), so it works offline.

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
    }).catch((err) => {
      workerPromise = null
      throw err
    })
  }
  return workerPromise
}

// Grey, evenly sized image – OCR reads this more reliably than a colour photo.
async function prepare(blob) {
  const img = await loadImage(blob)
  const canvas = imageToCanvas(img, 2000)
  const ctx = canvas.getContext('2d')
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const px = data.data
  for (let i = 0; i < px.length; i += 4) {
    const g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
    px[i] = px[i + 1] = px[i + 2] = g
  }
  ctx.putImageData(data, 0, 0)
  return canvasToBlob(canvas, 0.92)
}

// Jobs run one after another (one engine, small phone memory).
let queue = Promise.resolve()

export function readText(blob) {
  const job = queue.then(async () => {
    const worker = await getWorker()
    const image = await prepare(blob)
    const { data } = await worker.recognize(image)
    // For troubleshooting only: keeps the last text in memory when switched on by hand.
    if (localStorage.getItem('ocrDebug')) window.__ocrText = data.text
    return data.text || ''
  })
  queue = job.catch(() => {})
  return job
}
