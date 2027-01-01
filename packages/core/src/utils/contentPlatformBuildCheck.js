// CommonJS with no dependencies on purpose: `faststore build` (@faststore/cli)
// loads this file from the installed core before `next build` runs. Keeping the
// rule here lets ContentService and the build check share getContentPlatformPair,
// so both always read the same account/project pair.

/**
 * Content types a Content Platform store cannot render without: their absence
 * fails PLP/PDP with a 500, or ships home, search or every page's navbar and
 * footer empty with a 200.
 */
const REQUIRED_CONTENT_TYPES = [
  'plp',
  'pdp',
  'home',
  'globalSections',
  'search',
]

/**
 * Content types that stand in for a required one. Without `globalSections`,
 * `injectGlobalSections` builds the layout from the header and footer types,
 * so a store that publishes only those renders correctly.
 */
const FALLBACK_CONTENT_TYPES = {
  globalSections: ['globalHeaderSections', 'globalFooterSections'],
}

const DEFAULT_TIMEOUT_MS = 10_000

// @vtex/client-cp rethrows HTTP errors as a plain Error with this message.
const NOT_FOUND_ERROR = /^Request failed with status 404\b/

/**
 * The account/project pair the Content Platform is queried with. client-cp
 * calls the project `storeId`, which is not `api.storeId`.
 */
function getContentPlatformPair(config) {
  return {
    accountName: config?.api?.storeId,
    storeId: config?.contentSource?.project ?? 'faststore',
  }
}

function isContentPlatformConfig(config) {
  const type = config?.contentSource?.type
  return typeof type === 'string' && type.toLowerCase() === 'cp'
}

function withTimeout(promise, timeoutMs) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`timed out after ${timeoutMs}ms`)),
      timeoutMs
    )
    // Never keep the build process alive just for this check.
    timer.unref?.()
  })

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

function describePair({ accountName, storeId }) {
  return `account "${accountName}" (api.storeId) and project "${storeId}" (contentSource.project)`
}

function missingContentMessage(pair, missing) {
  return (
    `No published content on the Content Platform for ${describePair(pair)}. ` +
    `Missing content types: ${missing.join(', ')}. ` +
    'Pages that need them will render empty or fail with MissingContentError. ' +
    'Check api.storeId and contentSource.project in discovery.config.js, ' +
    'and that the content is published in that account and project.'
  )
}

function passedMessage(pair) {
  return `Content Platform content check passed for ${describePair(pair)}.`
}

/**
 * A 404 on the entries list means the pair has no such content: the Data Plane
 * answers 200 with an empty list today, but a 404 for a project that does not
 * exist in the account must still read as missing content.
 */
function isNotFound(reason) {
  return NOT_FOUND_ERROR.test(String(reason?.message ?? reason))
}

function describeFailure({ contentType, reason }) {
  return `${contentType} (${reason})`
}

function failedCheckMessage(pair, failed) {
  const failures = failed.map(describeFailure).join('; ')

  return (
    `Could not check the Content Platform content for ${describePair(pair)}: ` +
    `${failures}. The build continues without this check.`
  )
}

/**
 * Lists each required content type on the Content Platform, without a locale:
 * the Data Plane projects every published entry to every active locale and
 * resolves a missing locale to the store default, so whether a type has any
 * entry does not depend on the locale.
 *
 * A successful empty list, or a 404, is missing content. `globalSections` is
 * satisfied by `globalHeaderSections` or `globalFooterSections` too. Any other error
 * (network, timeout, 5XX, 401, 403, 429) is reported apart, so a Content
 * Platform outage never reads as missing content.
 *
 * `messages` are warnings; `info` holds the line logged when every required
 * type has content, so build logs show which stores ran the check.
 *
 * @returns {Promise<{ missing: string[], failed: Array<{ contentType: string, reason: string }>, messages: string[], info: string[] }>}
 */
async function checkContentPlatformContent({
  config,
  client,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  const pair = getContentPlatformPair(config)
  const contentTypes = [
    ...REQUIRED_CONTENT_TYPES,
    ...Object.values(FALLBACK_CONTENT_TYPES).flat(),
  ]
  const results = await Promise.allSettled(
    contentTypes.map((contentType) =>
      withTimeout(client.listEntries({ ...pair, contentType }), timeoutMs)
    )
  )

  // 'present', 'missing' or the reason the request failed.
  const status = {}
  results.forEach((result, index) => {
    const contentType = contentTypes[index]
    if (result.status === 'rejected' && !isNotFound(result.reason)) {
      status[contentType] = String(result.reason?.message ?? result.reason)
    } else if (result.status === 'fulfilled' && result.value?.entries?.length) {
      status[contentType] = 'present'
    } else {
      status[contentType] = 'missing'
    }
  })

  const missing = []
  const failed = []

  for (const contentType of REQUIRED_CONTENT_TYPES) {
    const fallbacks = (FALLBACK_CONTENT_TYPES[contentType] ?? []).map(
      (fallback) => status[fallback]
    )
    const own = status[contentType]

    if (own === 'present' || fallbacks.includes('present')) continue

    // Missing only when the type and every fallback are confirmed missing.
    const reason = [own, ...fallbacks].find(
      (value) => value !== 'missing' && value !== 'present'
    )
    if (reason) failed.push({ contentType, reason })
    else missing.push(contentType)
  }

  const messages = []
  if (missing.length > 0) messages.push(missingContentMessage(pair, missing))
  if (failed.length > 0) messages.push(failedCheckMessage(pair, failed))

  const info =
    missing.length === 0 && failed.length === 0 ? [passedMessage(pair)] : []

  return { missing, failed, messages, info }
}

module.exports = {
  REQUIRED_CONTENT_TYPES,
  checkContentPlatformContent,
  getContentPlatformPair,
  isContentPlatformConfig,
}
