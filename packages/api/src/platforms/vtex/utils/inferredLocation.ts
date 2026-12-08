export type InferredPostalCode =
  | { status: 'ok'; postalCode: string }
  | { status: 'noRule' | 'headerAbsent' | 'headerMalformed' }

export type HeaderMatch =
  | 'absent'
  | 'malformed'
  | 'equal'
  | 'different'
  | 'noRule'

type RequestHeaders = Record<string, unknown> | undefined

interface Rule {
  viewerCountry: string
  pattern: RegExp
  toPostalCode: (prefix: string) => string
}

// Keyed by the session country (ISO 3166-1 alpha-3).
const RULES: Record<string, Rule> = {
  BRA: {
    viewerCountry: 'BR',
    pattern: /^\d{5}$/,
    toPostalCode: (prefix) => `${prefix}-000`,
  },
}

const PREFIX_LENGTH = 5

type HeaderRead =
  | { status: 'ok'; rule: Rule; prefix: string }
  | { status: 'noRule' | 'absent' | 'malformed' }

// Trust boundary: the viewer headers are trusted as the CDN delivers them.
// Forwarding them to /api/graphql is a per-distribution prerequisite of the
// flag, and a request that reaches the origin another way can send any value.
// Such a value only picks the postal code of the requester's own VTEX session,
// which a shopper can already do by typing one, and Checkout must still
// recognize it. Cached responses stay keyed by the segment that produced them.
//
// Values are compared as they arrive: no trimming, no change of case.
function readHeaders(
  headers: RequestHeaders,
  sessionCountry: string
): HeaderRead {
  const rule = Object.hasOwn(RULES, sessionCountry)
    ? RULES[sessionCountry]
    : undefined

  if (!rule) {
    return { status: 'noRule' }
  }

  const value = headers?.['cloudfront-viewer-postal-code']

  if (value === undefined || value === '') {
    return { status: 'absent' }
  }

  if (headers?.['cloudfront-viewer-country'] !== rule.viewerCountry) {
    return { status: 'noRule' }
  }

  if (typeof value !== 'string' || !rule.pattern.test(value)) {
    return { status: 'malformed' }
  }

  return { status: 'ok', rule, prefix: value }
}

/**
 * Synthetic postal code from the `cloudfront-viewer-country` and
 * `cloudfront-viewer-postal-code` headers, by the rule of the session country.
 */
export function inferPostalCode(
  headers: RequestHeaders,
  sessionCountry: string
): InferredPostalCode {
  const read = readHeaders(headers, sessionCountry)

  switch (read.status) {
    case 'ok':
      return { status: 'ok', postalCode: read.rule.toPostalCode(read.prefix) }
    case 'absent':
      return { status: 'headerAbsent' }
    case 'malformed':
      return { status: 'headerMalformed' }
    default:
      return { status: 'noRule' }
  }
}

/**
 * For the report only: compares the header with the first digits of a postal
 * code the session already has.
 */
export function matchHeaderToPostalCode(
  headers: RequestHeaders,
  sessionCountry: string,
  postalCode: string
): HeaderMatch {
  const read = readHeaders(headers, sessionCountry)

  if (read.status !== 'ok') {
    return read.status
  }

  const sessionPrefix = postalCode.replaceAll(/\D/g, '').slice(0, PREFIX_LENGTH)

  return sessionPrefix === read.prefix ? 'equal' : 'different'
}
