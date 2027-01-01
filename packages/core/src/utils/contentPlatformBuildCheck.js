// CommonJS with no dependencies on purpose: `faststore build` (@faststore/cli)
// loads this file from the installed core before `next build` runs. Keeping the
// rule here lets ContentService and the build check share getContentPlatformPair,
// so both always read the same account/project pair.

/**
 * Content types a Content Platform store cannot render without: their absence
 * fails PLP/PDP with a 500, ships home or search empty with a 200, or, for
 * globalSections, fails every page (3.x has no fallback for it).
 */
const REQUIRED_CONTENT_TYPES = [
  'plp',
  'pdp',
  'home',
  'globalSections',
  'search',
]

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
    'Pages that need them will render empty or fail. ' +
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
 * A successful empty list, or a 404, is missing content. Any other error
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
  const results = await Promise.allSettled(
    REQUIRED_CONTENT_TYPES.map((contentType) =>
      withTimeout(client.listEntries({ ...pair, contentType }), timeoutMs)
    )
  )

  const missing = []
  const failed = []

  results.forEach((result, index) => {
    const contentType = REQUIRED_CONTENT_TYPES[index]
    if (result.status === 'rejected' && isNotFound(result.reason)) {
      missing.push(contentType)
    } else if (result.status === 'rejected') {
      failed.push({
        contentType,
        reason: String(result.reason?.message ?? result.reason),
      })
    } else if (!result.value?.entries?.length) {
      missing.push(contentType)
    }
  })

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
