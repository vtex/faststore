import {
  getSegmentShippingFacets,
  parseSegmentCookie,
} from './intelligentSearchRequest'

const LOCATION_FACETS = [
  'zip-code',
  'country',
  'coordinates',
  'deliveryZonesHash',
  'pickupPoint',
  'pickupPointsHash',
] as const

// A rounded negative zero ("-0.00") is the same cell as "0.00"
function toTwoDecimals(value: string) {
  const rounded = Number(value).toFixed(2)

  return rounded === '-0.00' ? '0.00' : rounded
}

/** Coordinates to two decimals (about 1 km), so GPS jitter keeps the same key. */
function roundCoordinates(coordinates: string) {
  const parts = coordinates.split(',')

  if (parts.length !== 2) return coordinates

  const [a, b] = parts

  if (!a || !b || !Number.isFinite(Number(a)) || !Number.isFinite(Number(b))) {
    return coordinates
  }

  return `${toTwoDecimals(a)},${toTwoDecimals(b)}`
}

/**
 * 53-bit string hash (cyrb53), the same as `hashContractScope` in
 * `@faststore/core`, which `@faststore/api` cannot import.
 */
function hash(value: string) {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0
    h1 = Math.imul(h1 ^ code, 2654435761)
    h2 = Math.imul(h2 ^ code, 1597334677)
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** `null` without a `zip-code`. Otherwise a base-36 hash of the six shipping facets. */
export function locationKeyOf(
  shipping: Record<string, string | undefined>
): string | null {
  if (!shipping['zip-code']) return null

  const parts = LOCATION_FACETS.map((facet) => {
    const value = shipping[facet] ?? ''

    return facet === 'coordinates' ? roundCoordinates(value) : value
  })

  return hash(parts.join('|'))
}

/**
 * Whether an answer computed for the request's `vtex_segment` would be cached
 * by the CDN under a key that names another location. The location reaches
 * the cache key only through `v`: the bare location key, or nothing for a
 * segment without `zip-code`. A `v` with `::` carries a timestamp, so one
 * browser alone uses it.
 */
export function isLocationOutsideCacheKey(
  cookieHeader: string | undefined,
  v: unknown
): boolean {
  if (typeof v === 'string' && v.includes('::')) return false

  const key = locationKeyOf(
    getSegmentShippingFacets(parseSegmentCookie(cookieHeader))
  )

  return (v || null) !== key
}
