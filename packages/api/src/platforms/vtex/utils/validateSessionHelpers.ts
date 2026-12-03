import type { GraphqlContext } from '..'
import type {
  StoreMarketingData,
  StoreSession,
} from '../../../__generated__/schema'
import type { Channel } from './channel'
import { resolveActiveContractDisplayName } from './contract'
import { getAuthCookie, parseJwt } from './cookies'
import {
  type HeaderMatch,
  inferPostalCode,
  matchHeaderToPostalCode,
} from './inferredLocation'
import { OTELLogger } from '../../../observability/telemetry'

export async function getPreciseLocationData(
  clients: GraphqlContext['clients'],
  country: string,
  postalCode: string
) {
  try {
    const address = await clients.commerce.checkout.address({
      postalCode,
      country,
    })

    const geoCoordinates = address.geoCoordinates
      ? {
          latitude: address.geoCoordinates[1],
          longitude: address.geoCoordinates[0],
        }
      : null

    return { city: address.city, geoCoordinates }
  } catch (err) {
    console.error(
      `Error while getting geo coordinates for the current postal code (${postalCode}) and country (${country}).\n`
    )

    throw err
  }
}

export type PostalCodeLookup =
  | { status: 'recognized'; city: string }
  | { status: 'notRecognized' }
  | { status: 'failed' }

export const POSTAL_CODE_LOOKUP = {
  timeLimitMs: 2_000,
  answerTtlMs: 60 * 60 * 1_000,
  failureTtlMs: 60 * 1_000,
  maxEntries: 10_000,
} as const

// Kept in insertion order, so the first key is the oldest one stored
const postalCodeOutcomes = new Map<
  string,
  { outcome: PostalCodeLookup; expiresAt: number }
>()
const runningPostalCodeLookups = new Map<string, Promise<PostalCodeLookup>>()

const TIME_LIMIT_REACHED = Symbol('timeLimitReached')

function rememberPostalCodeOutcome(key: string, outcome: PostalCodeLookup) {
  postalCodeOutcomes.delete(key)

  if (postalCodeOutcomes.size >= POSTAL_CODE_LOOKUP.maxEntries) {
    const oldest = postalCodeOutcomes.keys().next()

    if (!oldest.done) {
      postalCodeOutcomes.delete(oldest.value)
    }
  }

  const ttl =
    outcome.status === 'failed'
      ? POSTAL_CODE_LOOKUP.failureTtlMs
      : POSTAL_CODE_LOOKUP.answerTtlMs

  postalCodeOutcomes.set(key, { outcome, expiresAt: Date.now() + ttl })
}

/**
 * Asks Checkout once and never rejects. Adds no log line of its own; a failed
 * upstream request is logged with its URL by the shared fetch helper, as
 * every upstream call is.
 */
async function askCheckout(
  clients: GraphqlContext['clients'],
  country: string,
  postalCode: string,
  timeLimitMs: number
): Promise<PostalCodeLookup> {
  let timer: ReturnType<typeof setTimeout> | undefined

  try {
    const answer = clients.commerce.checkout.address({ postalCode, country })
    // An answer after the limit is discarded; its rejection must not go unhandled
    answer.catch(() => {})

    const timeLimit = new Promise<typeof TIME_LIMIT_REACHED>((resolve) => {
      timer = setTimeout(() => resolve(TIME_LIMIT_REACHED), timeLimitMs)
    })
    const address = await Promise.race([answer, timeLimit])

    if (address === TIME_LIMIT_REACHED) {
      return { status: 'failed' }
    }

    // fetchAPI resolves a 204 to undefined, whatever the declared type
    return address?.city
      ? { status: 'recognized', city: address.city }
      : { status: 'notRecognized' }
  } catch {
    return { status: 'failed' }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Never rejects. Outcomes are kept per process, keyed by `${country}:${postalCode}`.
 * The key has no account: one store per process, as `@faststore/core` runs it;
 * a host serving several accounts from one process would share answers.
 * `timeLimitMs` is a parameter only so that a test can shorten it.
 */
export function lookupPostalCode(
  clients: GraphqlContext['clients'],
  country: string,
  postalCode: string,
  timeLimitMs: number = POSTAL_CODE_LOOKUP.timeLimitMs
): Promise<PostalCodeLookup> {
  const key = `${country}:${postalCode}`
  const remembered = postalCodeOutcomes.get(key)

  if (remembered && Date.now() <= remembered.expiresAt) {
    return Promise.resolve(remembered.outcome)
  }

  const running = runningPostalCodeLookups.get(key)

  if (running) {
    return running
  }

  const lookup = askCheckout(clients, country, postalCode, timeLimitMs).then(
    (outcome) => {
      // A reset while this lookup ran leaves the memory as the reset left it
      if (runningPostalCodeLookups.get(key) === lookup) {
        runningPostalCodeLookups.delete(key)
        rememberPostalCodeOutcome(key, outcome)
      }

      return outcome
    }
  )

  runningPostalCodeLookups.set(key, lookup)

  return lookup
}

/** Test helper: empties the memory and the running lookups. */
export function resetPostalCodeLookups(): void {
  postalCodeOutcomes.clear()
  runningPostalCodeLookups.clear()
}

export function buildSessionSearchParams(
  search: string,
  channel: Required<Channel>,
  postalCode: string,
  country: string,
  geoCoordinates: StoreSession['geoCoordinates'],
  locale: string
) {
  const params = new URLSearchParams(search)

  // Remove facets so they do not interfere with session data / vtex_segment
  if (params.has('facets')) {
    params.delete('facets')
  }

  params.set('sc', params.get('sc') ?? channel.salesChannel)

  if (postalCode) {
    params.set('postalCode', postalCode)
  }

  if (country) {
    params.set('country', country)
  }

  if (geoCoordinates) {
    params.set(
      'geoCoordinates',
      `${geoCoordinates.longitude},${geoCoordinates.latitude}` // long,lat is the format expected
    )
  }

  // Sending the locale to the session, the store-session app will update cultureInfo
  params.set('locale', locale)

  return params
}

export function buildMarketingData(
  params: URLSearchParams,
  oldMarketingData: StoreSession['marketingData']
): StoreMarketingData {
  return {
    utmCampaign:
      params.get('utm_campaign') ?? oldMarketingData?.utmCampaign ?? '',
    utmMedium: params.get('utm_medium') ?? oldMarketingData?.utmMedium ?? '',
    utmSource: params.get('utm_source') ?? oldMarketingData?.utmSource ?? '',
    utmiCampaign: params.get('utmi_cp') ?? oldMarketingData?.utmiCampaign ?? '',
    utmiPage: params.get('utmi_p') ?? oldMarketingData?.utmiPage ?? '',
    utmiPart: params.get('utmi_pc') ?? oldMarketingData?.utmiPart ?? '',
  }
}

export async function resolveJwtClaims(
  clients: GraphqlContext['clients'],
  cookie: string | undefined,
  account: string
) {
  const jwt = parseJwt(getAuthCookie(cookie ?? '', account))
  let isValidJwt = false

  if (jwt) {
    try {
      const vtexIdResponse = await clients.commerce.vtexid.validate()
      isValidJwt = vtexIdResponse?.authStatus?.toLowerCase() === 'success'
    } catch (error) {
      console.warn('JWT validation failed:', error)
      isValidJwt = false
    }
  }

  return {
    customerId: isValidJwt ? jwt?.customerId : undefined,
    unitId: isValidJwt ? jwt?.unitId : undefined,
  }
}

export async function resolveSellerInRegion(
  clients: GraphqlContext['clients'],
  channel: Required<Channel>,
  postalCode: string,
  geoCoordinates: StoreSession['geoCoordinates'],
  country: string,
  salesChannel: string
) {
  if (!channel.seller || !(postalCode || geoCoordinates)) {
    return undefined
  }

  const regionData = await clients.commerce.checkout.region({
    postalCode,
    geoCoordinates,
    country,
    salesChannel,
  })
  const region = regionData?.[0]

  return region?.sellers.find((seller) => channel.seller === seller.id)?.id
}

function shopperString(value: { value?: unknown } | null | undefined): string {
  return typeof value?.value === 'string' ? value.value : ''
}

/**
 * First value that is a non-blank string, trimmed. Session values and JWT
 * claims are only nominally typed, so anything else is skipped.
 */
export function firstNonBlank(...values: unknown[]): string {
  for (const value of values) {
    const trimmed = typeof value === 'string' ? value.trim() : ''
    if (trimmed) return trimmed
  }

  return ''
}

export type InferenceOutcome =
  | 'applied'
  | 'deliveryPromiseDisabled'
  | 'mandatory'
  | 'defaultPostalCode'
  | 'sessionPostalCode'
  | 'b2b'
  | 'noRule'
  | 'headerAbsent'
  | 'headerMalformed'
  | 'lookupFailed'
  | 'notRecognized'

export type InferredLocation = {
  outcome: InferenceOutcome
  /**
   * For the report: how the header compares with the session postal code,
   * set whenever the session has one, whatever the outcome.
   */
  header?: HeaderMatch
  /** Only for `applied`. */
  postalCode?: string
  city?: string
}

function readConfig(config: unknown, ...path: string[]): unknown {
  let current = config

  for (const key of path) {
    if (typeof current !== 'object' || current === null) return undefined
    current = (current as Record<string, unknown>)[key]
  }

  return current
}

export function isDeliveryPromiseEnabled(discoveryConfig: unknown): boolean {
  return readConfig(discoveryConfig, 'deliveryPromise', 'enabled') === true
}

/** `null` with the flag off. Conditions are checked in the order of `InferenceOutcome`. */
export async function resolveInferredLocation(args: {
  clients: GraphqlContext['clients']
  headers: GraphqlContext['headers'] | undefined
  discoveryConfig: Record<string, unknown> | undefined
  session: { postalCode: string; country: string; b2b?: unknown }
  unitId?: unknown
}): Promise<InferredLocation | null> {
  const { clients, discoveryConfig, session } = args
  const headers = args.headers ?? {}

  if (
    readConfig(
      discoveryConfig,
      'deliveryPromise',
      'inferredLocation',
      'enabled'
    ) !== true
  ) {
    return null
  }

  const header = firstNonBlank(session.postalCode)
    ? matchHeaderToPostalCode(headers, session.country, session.postalCode)
    : undefined
  const done = (outcome: InferenceOutcome): InferredLocation =>
    header ? { outcome, header } : { outcome }

  if (!isDeliveryPromiseEnabled(discoveryConfig)) {
    return done('deliveryPromiseDisabled')
  }

  // Truthy, as core reads it to open the blocking modal; the enabling flags stay strict
  if (readConfig(discoveryConfig, 'deliveryPromise', 'mandatory')) {
    return done('mandatory')
  }

  if (firstNonBlank(readConfig(discoveryConfig, 'session', 'postalCode'))) {
    return done('defaultPostalCode')
  }

  if (firstNonBlank(session.postalCode)) {
    return done('sessionPostalCode')
  }

  const isB2b =
    (typeof session.b2b === 'object' && session.b2b !== null) ||
    firstNonBlank(args.unitId) !== ''

  if (isB2b) {
    return done('b2b')
  }

  const inferred = inferPostalCode(headers, session.country)

  if (inferred.status !== 'ok') {
    return done(inferred.status)
  }

  const lookup = await lookupPostalCode(
    clients,
    session.country,
    inferred.postalCode
  )

  if (lookup.status === 'failed') {
    return done('lookupFailed')
  }

  if (lookup.status === 'notRecognized') {
    return done('notRecognized')
  }

  return {
    outcome: 'applied',
    postalCode: inferred.postalCode,
    city: lookup.city,
  }
}

export const INFERENCE_REPORT_RATE = 0.1

/**
 * Writes the outcome, and the header comparison when set, as one JSON line
 * for one validation in ten. The line carries no postal code or city.
 */
export function reportInferredLocation(
  location: InferredLocation,
  random: () => number = Math.random
): void {
  if (random() < INFERENCE_REPORT_RATE) {
    const line = JSON.stringify({
      event: 'faststore.inferredLocation',
      rate: INFERENCE_REPORT_RATE,
      outcome: location.outcome,
      ...(location.header ? { header: location.header } : {}),
    })

    console.warn(line)
    OTELLogger('warn', '%s', line)
  }
}

/**
 * Organizational unit of the shopper, from the session or the JWT claim.
 * Buyer Portal identifies its buyers by the unit; `isRepresentative` alone is
 * not enough, since it can be true outside B2B.
 */
export function resolveB2bUnitId(
  authentication: { unitId?: { value?: string | null } | null } | null,
  jwtUnitId?: unknown
): string {
  return firstNonBlank(authentication?.unitId?.value, jwtUnitId)
}

/**
 * Returns `null` unless the shopper has both an organizational unit and a
 * contract, the rule Buyer Portal uses for a B2B session.
 *
 * The contract falls back from the session's active contract to the session's
 * authentication namespace and then to the JWT claim. Blank values fall
 * through, so an empty session value never hides the claim.
 *
 * The deprecated `isRepresentative` field stays `true` whenever `b2b` is
 * returned, so consumers that still read it keep working.
 */
export function buildB2bSession(args: {
  authentication: {
    customerId?: { value?: string | null } | null
    unitName?: { value?: string | null } | null
    unitId?: { value?: string | null } | null
    storeUserEmail?: { value?: string | null } | null
  } | null
  shopper: {
    firstName?: { value?: unknown } | null
    lastName?: { value?: unknown } | null
    organizationManager?: { value?: boolean | null } | null
    activeContractId?: { value?: string | null } | null
  } | null
  publicData: { postalCode?: { value?: string | null } | null } | null
  profile: Parameters<typeof resolveActiveContractDisplayName>[1]
  contract: Parameters<typeof resolveActiveContractDisplayName>[0]
  customerId?: string
  unitId?: string
}) {
  const unitId = resolveB2bUnitId(args.authentication, args.unitId)
  const customerId = firstNonBlank(
    args.shopper?.activeContractId?.value,
    args.authentication?.customerId?.value,
    args.customerId
  )

  if (!unitId || !customerId) {
    return null
  }

  const firstName = shopperString(args.shopper?.firstName)
  const lastName = shopperString(args.shopper?.lastName)

  return {
    isRepresentative: true,
    customerId,
    unitName: args.authentication?.unitName?.value ?? '',
    unitId,
    firstName,
    lastName,
    userName: `${firstName} ${lastName}`.trim(),
    userEmail: args.authentication?.storeUserEmail?.value ?? '',
    savedPostalCode: args.publicData?.postalCode?.value ?? '',
    contractName: resolveActiveContractDisplayName(args.contract, args.profile),
    organizationManager: args.shopper?.organizationManager?.value ?? false,
  }
}

export function buildPersonFromProfile(
  profile: {
    id?: { value?: string | null } | null
    email?: { value?: string | null } | null
    firstName?: { value?: string | null } | null
    lastName?: { value?: string | null } | null
  } | null
) {
  if (!profile?.id) {
    return null
  }

  return {
    id: profile.id?.value ?? '',
    email: profile.email?.value ?? '',
    givenName: profile.firstName?.value ?? '',
    familyName: profile.lastName?.value ?? '',
  }
}
