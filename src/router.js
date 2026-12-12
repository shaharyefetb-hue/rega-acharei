import { useEffect, useState } from 'react'

// Tiny hash router: every screen has its own address (#/accident/3),
// so the phone's own Back button and gesture work as expected.
function currentPath() {
  return window.location.hash.replace(/^#/, '') || '/'
}

export function navigate(path) {
  window.location.hash = path
}

// Change screen without adding a history entry (so "Back" skips this hop).
export function replaceRoute(path) {
  const url = new URL(window.location.href)
  url.hash = path
  window.location.replace(url.toString())
}

export function goBack() {
  window.history.back()
}

export function useRoute() {
  const [path, setPath] = useState(currentPath)

  useEffect(() => {
    const onChange = () => {
      setPath(currentPath())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return path
}
