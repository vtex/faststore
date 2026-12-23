import {
  INFERRED_LOCATION_FALLBACKS,
  INFERRED_LOCATION_PRIMARY_PREFIXES,
} from './inferredLocationFallbacks.generated'

const SYNTHETIC_POSTAL_CODE = /^(\d{5})-000$/

/**
 * Brazilian five-digit CEP prefix ranges by state. A prefix without a CEP of
 * its own is looked up only inside the range of its state, so a gap next to a
 * state boundary never resolves into a city of another state.
 */
const POSTAL_PREFIX_STATE_RANGES: readonly {
  state: string
  start: number
  end: number
}[] = [
  { state: 'SP', start: 1000, end: 19999 },
  { state: 'RJ', start: 20000, end: 28999 },
  { state: 'ES', start: 29000, end: 29999 },
  { state: 'MG', start: 30000, end: 39999 },
  { state: 'BA', start: 40000, end: 48999 },
  { state: 'SE', start: 49000, end: 49999 },
  { state: 'PE', start: 50000, end: 56999 },
  { state: 'AL', start: 57000, end: 57999 },
  { state: 'PB', start: 58000, end: 58999 },
  { state: 'RN', start: 59000, end: 59999 },
  { state: 'CE', start: 60000, end: 63999 },
  { state: 'PI', start: 64000, end: 64999 },
  { state: 'MA', start: 65000, end: 65999 },
  { state: 'PA', start: 66000, end: 68899 },
  { state: 'AP', start: 68900, end: 68999 },
  { state: 'AM', start: 69000, end: 69299 },
  { state: 'RR', start: 69300, end: 69399 },
  { state: 'AM', start: 69400, end: 69899 },
  { state: 'AC', start: 69900, end: 69999 },
  { state: 'DF', start: 70000, end: 72799 },
  { state: 'GO', start: 72800, end: 72999 },
  { state: 'DF', start: 73000, end: 73699 },
  { state: 'GO', start: 73700, end: 76799 },
  { state: 'RO', start: 76800, end: 76999 },
  { state: 'TO', start: 77000, end: 77999 },
  { state: 'MT', start: 78000, end: 78899 },
  { state: 'MS', start: 79000, end: 79999 },
  { state: 'PR', start: 80000, end: 87999 },
  { state: 'SC', start: 88000, end: 89999 },
  { state: 'RS', start: 90000, end: 99999 },
]

let fallbacks: Map<string, string> | undefined
let validPrefixesByState: Map<string, number[]> | undefined
let validPrefixSet: Set<number> | undefined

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

function stateOfPrefix(prefix: number): string | null {
  const range = POSTAL_PREFIX_STATE_RANGES.find(
    ({ start, end }) => prefix >= start && prefix <= end
  )

  return range?.state ?? null
}

function getValidPrefixes() {
  if (!validPrefixesByState || !validPrefixSet) {
    validPrefixesByState = new Map()
    validPrefixSet = new Set()

    const add = (prefix: number) => {
      if (validPrefixSet?.has(prefix)) return

      const state = stateOfPrefix(prefix)

      if (!state) return

      validPrefixSet?.add(prefix)
      const list = validPrefixesByState?.get(state)

      if (list) {
        list.push(prefix)
      } else {
        validPrefixesByState?.set(state, [prefix])
      }
    }

    for (const line of INFERRED_LOCATION_PRIMARY_PREFIXES.split('\n')) {
      for (let index = 0; index + 4 <= line.length; index += 4) {
        const prefix = Number.parseInt(line.slice(index, index + 4), 36)

        if (Number.isFinite(prefix)) {
          add(prefix)
        }
      }
    }

    for (const prefix of getFallbacks().keys()) {
      add(Number.parseInt(prefix, 10))
    }

    for (const list of validPrefixesByState.values()) {
      list.sort((a, b) => a - b)
    }
  }

  return {
    byState: validPrefixesByState,
    set: validPrefixSet,
  }
}

function formatPrefix(prefix: number): string {
  return String(prefix).padStart(5, '0')
}

function suffixForPrefix(prefix: string): string {
  const suffix = getFallbacks().get(prefix)

  return suffix && suffix !== '000' ? suffix : '000'
}

function nearestValidPrefix(prefix: number): number | null {
  const state = stateOfPrefix(prefix)

  if (!state) return null

  const list = getValidPrefixes().byState.get(state)

  if (!list || list.length === 0) return null

  let low = 0
  let high = list.length

  while (low < high) {
    const middle = (low + high) >> 1

    if (list[middle] < prefix) {
      low = middle + 1
    } else {
      high = middle
    }
  }

  if (low === 0) return list[0]
  if (low === list.length) return list[list.length - 1]

  const before = list[low - 1]
  const after = list[low]

  return prefix - before <= after - prefix ? before : after
}

/**
 * Fallback postal code for the synthetic `<prefix>-000` of a Brazilian
 * inferred location. Returns the same-prefix fallback when one was validated,
 * or the CEP of the nearest valid prefix in the same state when the inferred
 * prefix has no CEP range (for example `01000`). `null` when the input is not
 * a synthetic `<5 digits>-000` postal code or the prefix is outside Brazil.
 */
export function fallbackForInferredPostalCode(
  postalCode: string
): string | null {
  const match = SYNTHETIC_POSTAL_CODE.exec(postalCode)

  if (!match) return null

  const prefix = match[1]
  const numericPrefix = Number(prefix)
  const samePrefix = getFallbacks().get(prefix)

  if (samePrefix && samePrefix !== '000') {
    return `${prefix}-${samePrefix}`
  }

  // A prefix with a recognized `<prefix>-000` needs no fallback; if Checkout
  // missed it once, moving to another prefix would not help.
  if (getValidPrefixes().set.has(numericPrefix)) {
    return null
  }

  const nearest = nearestValidPrefix(numericPrefix)

  if (nearest === null) return null

  const nearestPrefix = formatPrefix(nearest)

  return `${nearestPrefix}-${suffixForPrefix(nearestPrefix)}`
}
