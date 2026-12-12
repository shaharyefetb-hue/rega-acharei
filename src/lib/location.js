// GPS position of the accident, and (when there is internet) the street address.

export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('unsupported'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          at: Date.now()
        }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 }
    )
  })
}

// Address from coordinates via OpenStreetMap (free). Only the coordinates are sent.
export async function reverseGeocode({ lat, lng }) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=he&zoom=18`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('geocode failed')
  const data = await res.json()
  const a = data.address || {}
  const street = [a.road, a.house_number].filter(Boolean).join(' ')
  const city = a.city || a.town || a.village || a.suburb || ''
  const text = [street, city].filter(Boolean).join(', ')
  return text || data.display_name || ''
}

export function mapLink({ lat, lng }) {
  return `https://www.google.com/maps?q=${lat},${lng}`
}
