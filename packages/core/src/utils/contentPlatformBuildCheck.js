// CommonJS on purpose: next.config.js requires this file directly, before any
// TypeScript is compiled. ContentService imports getContentPlatformPair too, so
// the build check and the runtime always read the same account/project pair.

/** Content types a store cannot render without. See SO-741. */
const REQUIRED_CONTENT_TYPES = ['plp', 'pdp', 'home', 'globalSections']

const DEFAULT_TIMEOUT_MS = 10_000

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

/**
 * Lists each required content type on the Content Platform and returns a
 * warning when any of them has no published entry, or `undefined` when all of
 * them have one. Only warns: a Content Platform outage must not block deploys.
 *
 * Entries are listed without a locale, so any published entry counts,
 * whatever its locale.
 */
async function checkContentPlatformContent({
  config,
  client,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  if (!isContentPlatformConfig(config)) return undefined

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
    if (result.status === 'rejected') {
      failed.push(`${contentType} (${result.reason?.message ?? result.reason})`)
    } else if (!result.value?.entries?.length) {
      missing.push(contentType)
    }
  })

  const messages = []

  if (missing.length > 0) {
    messages.push(
      `[FastStore] No published content on the Content Platform for ${describePair(pair)}. ` +
        `Missing content types: ${missing.join(', ')}. ` +
        'Pages that need them will render empty or fail with MissingContentError. ' +
        'Check api.storeId and contentSource.project in discovery.config.js, ' +
        'and that the content is published in that account and project.'
    )
  }

  if (failed.length > 0) {
    messages.push(
      `[FastStore] Could not check the Content Platform content for ${describePair(pair)}: ` +
        `${failed.join('; ')}. The build continues without this check.`
    )
  }

  return messages.length > 0 ? messages.join('\n') : undefined
}

module.exports = {
  REQUIRED_CONTENT_TYPES,
  checkContentPlatformContent,
  getContentPlatformPair,
  isContentPlatformConfig,
}
