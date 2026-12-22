import { INFERRED_LOCATION_FALLBACKS } from './inferredLocationFallbacks.generated'

const SYNTHETIC_POSTAL_CODE = /^(\d{5})-000$/

let fallbacks: Map<string, string> | undefined

function getFallbacks() {
  if (!fallbacks) {
    fallbacks = new Map()

    for (const line of INFERRED_LOCATION_FALLBACKS.split('\n')) {
      if (line.length === 8) {
        fallbacks.set(line.slice(0, 5), line.slice(5))
      }
    }
  }

  return fallbacks
}

/**
 * Fallback postal code for the synthetic `<prefix>-000` of a Brazilian
 * inferred location. `null` when the prefix has no entry or the input is not
 * a synthetic `<5 digits>-000` postal code.
 */
export function fallbackForInferredPostalCode(
  postalCode: string
): string | null {
  const match = SYNTHETIC_POSTAL_CODE.exec(postalCode)

  if (!match) return null

  const prefix = match[1]
  const suffix = getFallbacks().get(prefix)

  if (!suffix || suffix === '000') return null

  return `${prefix}-${suffix}`
}
