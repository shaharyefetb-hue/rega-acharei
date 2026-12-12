// Copies the OCR (text reading) engine and the Hebrew language model into public/ocr,
// so the app can read documents fully offline. Runs automatically before dev/build.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'ocr')
mkdirSync(out, { recursive: true })

const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  // Fast engine for phones with SIMD support (almost all current phones) – saved for offline use.
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  // Fallback for older phones – downloaded only if needed.
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['node_modules/@tesseract.js-data/heb/4.0.0_best_int/heb.traineddata.gz', 'heb.traineddata.gz'],
  // English model: licences mix Hebrew with Latin letters and numbers (e.g. "4d").
  ['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz']
]

for (const [from, to] of files) copyFileSync(join(root, from), join(out, to))
console.log(`OCR assets copied to public/ocr (${files.length} files)`)
