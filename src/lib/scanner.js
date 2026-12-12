// Document scanner, running fully on the phone with OpenCV.js:
// find the document's 4 corners, straighten it (perspective warp), sharpen it,
// and check whether the result is blurry or dark.

// The OpenCV file is shipped as-is and loaded with a plain <script> tag – the way it is
// designed to run in a browser. (Bundling it wraps it in a fake Promise that breaks loading.)
import openCvUrl from '@techstark/opencv-js/dist/opencv.js?url'

let cvPromise = null

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = resolve
    script.onerror = () => {
      script.remove()
      reject(new Error('OpenCV script failed to load'))
    }
    document.head.appendChild(script)
  })
}

// OpenCV is big (~13MB), so it loads only when the scanner is first used,
// then stays saved on the phone for offline use.
// The result is wrapped in { cv } because the OpenCV object can look "thenable",
// and returning it directly from a promise could make the promise wait forever.
export function loadOpenCv() {
  if (!cvPromise) {
    cvPromise = loadScript(openCvUrl)
      .then(
        () =>
          new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('OpenCV load timeout')), 30000)
            const done = (cv) => {
              clearTimeout(timer)
              resolve({ cv })
            }
            const g = window.cv
            if (!g) reject(new Error('OpenCV missing'))
            else if (g.Mat) done(g)
            else if (typeof g.then === 'function') g.then(done, reject)
            else g.onRuntimeInitialized = () => done(g)
          })
      )
      .catch((err) => {
        cvPromise = null // allow a retry next time
        throw err
      })
  }
  return cvPromise
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

// Order 4 points as top-left, top-right, bottom-right, bottom-left.
export function orderCorners(points) {
  const bySum = [...points].sort((a, b) => a.x + a.y - (b.x + b.y))
  const byDiff = [...points].sort((a, b) => a.y - a.x - (b.y - b.x))
  return [bySum[0], byDiff[0], bySum[3], byDiff[3]]
}

// A default frame (10% inside the edges) for when nothing was found.
export function defaultCorners(width, height) {
  const mx = width * 0.1
  const my = height * 0.1
  return [
    { x: mx, y: my },
    { x: width - mx, y: my },
    { x: width - mx, y: height - my },
    { x: mx, y: height - my }
  ]
}

// Returns 4 corners in the canvas's coordinates, or null if no document was found.
export function detectCorners(cv, canvas) {
  const scale = Math.min(1, 800 / Math.max(canvas.width, canvas.height))
  const small = document.createElement('canvas')
  small.width = Math.round(canvas.width * scale)
  small.height = Math.round(canvas.height * scale)
  small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height)

  const src = cv.imread(small)
  const channels = new cv.MatVector()
  const channelEdges = new cv.Mat()
  const edges = new cv.Mat()
  const contours = new cv.MatVector()
  const hierarchy = new cv.Mat()
  const kernel = cv.Mat.ones(3, 3, cv.CV_8U)
  let best = null

  try {
    // Look for edges in each colour channel separately and combine them: a blue stripe
    // on dark asphalt is hard to see in grey, but very clear in the blue channel.
    cv.split(src, channels)
    for (let ch = 0; ch < 3; ch++) {
      const channel = channels.get(ch)
      cv.GaussianBlur(channel, channel, new cv.Size(5, 5), 0)
      cv.Canny(channel, channelEdges, 40, 120)
      if (ch === 0) channelEdges.copyTo(edges)
      else cv.bitwise_or(edges, channelEdges, edges)
      channel.delete()
    }
    cv.dilate(edges, edges, kernel)
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE)

    // For each big shape, take its outer outline (convex hull) and simplify it
    // until it has 4 corners. This keeps the whole card even when a coloured
    // stripe on it creates an extra inner edge.
    const imageArea = small.width * small.height
    const minArea = imageArea * 0.12
    let bestArea = 0
    for (let i = 0; i < contours.size(); i++) {
      const c = contours.get(i)
      const hull = new cv.Mat()
      cv.convexHull(c, hull, false, true)
      const area = cv.contourArea(hull)
      if (area > minArea && area < imageArea * 0.98 && area > bestArea) {
        const peri = cv.arcLength(hull, true)
        for (const eps of [0.02, 0.03, 0.04, 0.06, 0.08]) {
          const approx = new cv.Mat()
          cv.approxPolyDP(hull, approx, eps * peri, true)
          const ok = approx.rows === 4 && cv.isContourConvex(approx)
          if (ok) {
            bestArea = area
            best = []
            for (let j = 0; j < 4; j++) {
              best.push({ x: approx.data32S[j * 2] / scale, y: approx.data32S[j * 2 + 1] / scale })
            }
          }
          approx.delete()
          if (ok || approx.rows < 4) break
        }
      }
      hull.delete()
      c.delete()
    }
  } finally {
    src.delete(); channels.delete(); channelEdges.delete(); edges.delete(); contours.delete(); hierarchy.delete(); kernel.delete()
  }
  return best ? orderCorners(best) : null
}

// Straighten the document inside `corners` and sharpen it. Returns a new canvas.
export function warpAndEnhance(cv, canvas, corners, maxSide = 2000) {
  const [tl, tr, br, bl] = orderCorners(corners)
  let w = Math.max(dist(tl, tr), dist(bl, br))
  let h = Math.max(dist(tl, bl), dist(tr, br))
  const s = Math.min(1, maxSide / Math.max(w, h))
  w = Math.max(1, Math.round(w * s))
  h = Math.max(1, Math.round(h * s))

  const src = cv.imread(canvas)
  const dst = new cv.Mat()
  const blur = new cv.Mat()
  const from = cv.matFromArray(4, 1, cv.CV_32FC2, [tl.x, tl.y, tr.x, tr.y, br.x, br.y, bl.x, bl.y])
  const to = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w, 0, w, h, 0, h])
  const M = cv.getPerspectiveTransform(from, to)
  const out = document.createElement('canvas')
  try {
    cv.warpPerspective(src, dst, M, new cv.Size(w, h), cv.INTER_LINEAR, cv.BORDER_REPLICATE)
    // Gentle sharpening (unsharp mask) and a touch more contrast, so small print reads clearly.
    cv.GaussianBlur(dst, blur, new cv.Size(0, 0), 2.5)
    cv.addWeighted(dst, 1.6, blur, -0.6, 0, dst)
    dst.convertTo(dst, -1, 1.08, 4)
    cv.imshow(out, dst)
  } finally {
    src.delete(); dst.delete(); blur.delete(); from.delete(); to.delete(); M.delete()
  }
  return out
}

// Simple quality check: is it blurry? is it dark?
export function checkQuality(cv, canvas) {
  const scale = Math.min(1, 1000 / Math.max(canvas.width, canvas.height))
  const small = document.createElement('canvas')
  small.width = Math.round(canvas.width * scale)
  small.height = Math.round(canvas.height * scale)
  small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height)

  const src = cv.imread(small)
  const gray = new cv.Mat()
  const lap = new cv.Mat()
  const mean = new cv.Mat()
  const std = new cv.Mat()
  try {
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY)
    const brightness = cv.mean(gray)[0]
    cv.Laplacian(gray, lap, cv.CV_64F)
    cv.meanStdDev(lap, mean, std)
    const sharpness = std.data64F[0] ** 2
    return { blurry: sharpness < 60, dark: brightness < 70 }
  } finally {
    src.delete(); gray.delete(); lap.delete(); mean.delete(); std.delete()
  }
}
