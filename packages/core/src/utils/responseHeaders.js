/**
 * Response headers configured by the store through the `headers` key of
 * `discovery.config`. The entries use the format of the Next.js `headers()`
 * option (`source` + `headers`), restricted to a closed list of security
 * headers so a store cannot override headers that the core, Next.js or the
 * hosting rely on (`Cache-Control`, `Set-Cookie`, `Content-Type`, ...).
 *
 * This file is required by `next.config.js`, so it must stay CommonJS.
 */

/**
 * Allowed headers, by lowercase name, with the canonical name used in the
 * response and an optional check of the value. A check returns an error
 * message, or `undefined` when the value is valid.
 */
const ALLOWED_HEADERS = {
  'strict-transport-security': {
    name: 'Strict-Transport-Security',
    check: (value) => {
      const names = value
        .split(';')
        .map((directive) => directive.split('=')[0].trim().toLowerCase())
        .filter(Boolean)
      const repeated = names.filter((name, i) => names.indexOf(name) !== i)

      // Browsers ignore the whole header when a directive repeats (RFC 6797,
      // section 6.1), so the policy would silently not apply.
      if (repeated.length > 0) {
        return `repeats the directive ${[...new Set(repeated)].join(', ')}, which makes browsers ignore the header`
      }

      return /(^|;)\s*max-age=\d+\s*(;|$)/i.test(value)
        ? undefined
        : 'must contain max-age=<seconds> (e.g. "max-age=31536000")'
    },
  },
  'content-security-policy': { name: 'Content-Security-Policy' },
  'content-security-policy-report-only': {
    name: 'Content-Security-Policy-Report-Only',
  },
  'x-frame-options': {
    name: 'X-Frame-Options',
    check: (value) =>
      /^(DENY|SAMEORIGIN)$/i.test(value)
        ? undefined
        : 'must be DENY or SAMEORIGIN (to allow other origins, use the frame-ancestors directive of Content-Security-Policy)',
  },
  'referrer-policy': {
    name: 'Referrer-Policy',
    check: (value) => {
      const allowed = [
        'no-referrer',
        'no-referrer-when-downgrade',
        'origin',
        'origin-when-cross-origin',
        'same-origin',
        'strict-origin',
        'strict-origin-when-cross-origin',
        'unsafe-url',
      ]
      const invalid = value
        .split(',')
        .map((token) => token.trim().toLowerCase())
        .filter((token) => !allowed.includes(token))

      return invalid.length === 0
        ? undefined
        : `has unknown policy ${invalid.map((t) => JSON.stringify(t)).join(', ')}. Allowed: ${allowed.join(', ')}`
    },
  },
  'permissions-policy': { name: 'Permissions-Policy' },
  'x-content-type-options': {
    name: 'X-Content-Type-Options',
    check: (value) =>
      /^nosniff$/i.test(value) ? undefined : 'must be nosniff',
  },
}

const ALLOWED_HEADER_NAMES = Object.values(ALLOWED_HEADERS).map((h) => h.name)

const ENTRY_KEYS = ['source', 'headers']
const HEADER_KEYS = ['key', 'value']

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const describe = (value) =>
  value === undefined ? 'undefined' : JSON.stringify(value)

/**
 * Validates the `headers` key of `discovery.config`.
 *
 * @returns {string[]} one message per problem found; empty when valid.
 */
function validateResponseHeaders(config) {
  if (config === undefined || config === null) return []

  if (!Array.isArray(config)) {
    return [
      `headers must be an array of { source, headers } entries, received ${describe(config)}`,
    ]
  }

  const errors = []

  config.forEach((entry, i) => {
    const at = `headers[${i}]`

    if (!isPlainObject(entry)) {
      errors.push(`${at} must be an object with source and headers`)
      return
    }

    Object.keys(entry)
      .filter((key) => !ENTRY_KEYS.includes(key))
      .forEach((key) =>
        errors.push(
          `${at}.${key} is not supported. Each entry accepts only: ${ENTRY_KEYS.join(', ')}`
        )
      )

    if (typeof entry.source !== 'string' || !entry.source.startsWith('/')) {
      errors.push(
        `${at}.source must be a path pattern starting with "/" (e.g. "/:path*"), received ${describe(entry.source)}`
      )
    }

    if (!Array.isArray(entry.headers) || entry.headers.length === 0) {
      errors.push(`${at}.headers must be a non-empty array of { key, value }`)
      return
    }

    const seen = new Set()

    entry.headers.forEach((header, j) => {
      const hat = `${at}.headers[${j}]`

      if (!isPlainObject(header)) {
        errors.push(`${hat} must be an object with key and value`)
        return
      }

      Object.keys(header)
        .filter((key) => !HEADER_KEYS.includes(key))
        .forEach((key) =>
          errors.push(
            `${hat}.${key} is not supported. Each header accepts only: ${HEADER_KEYS.join(', ')}`
          )
        )

      if (typeof header.key !== 'string' || header.key.trim() === '') {
        errors.push(`${hat}.key must be a non-empty string`)
        return
      }

      const allowed = ALLOWED_HEADERS[header.key.trim().toLowerCase()]

      if (!allowed) {
        errors.push(
          `${hat}.key "${header.key}" is not allowed. Allowed headers: ${ALLOWED_HEADER_NAMES.join(', ')}`
        )
        return
      }

      if (seen.has(allowed.name)) {
        errors.push(`${hat}.key "${allowed.name}" is repeated in ${at}`)
      }
      seen.add(allowed.name)

      if (typeof header.value !== 'string' || header.value.trim() === '') {
        errors.push(
          `${hat}.value of ${allowed.name} must be a non-empty string`
        )
        return
      }

      if (/[\r\n]/.test(header.value)) {
        errors.push(
          `${hat}.value of ${allowed.name} must not contain line breaks`
        )
        return
      }

      // Node refuses to send a header with other characters (ERR_INVALID_CHAR),
      // which would fail every matching response at runtime, not at build.
      if (/[^\t\x20-\x7e]/.test(header.value)) {
        errors.push(
          `${hat}.value of ${allowed.name} must use only printable ASCII characters (check for curly quotes like \u2018 \u2019 copied from a document)`
        )
        return
      }

      const problem = allowed.check?.(header.value.trim())
      if (problem) {
        errors.push(`${hat}.value of ${allowed.name} ${problem}`)
      }
    })
  })

  return errors
}

/**
 * Builds the value of the Next.js `headers()` option from the `headers` key
 * of `discovery.config`, with canonical header names and trimmed values.
 *
 * @throws {Error} listing every problem when the config is invalid.
 * @returns {Array<{ source: string, headers: Array<{ key: string, value: string }> }>}
 */
function getResponseHeaders(config) {
  const errors = validateResponseHeaders(config)

  if (errors.length > 0) {
    throw new Error(
      `[FastStore] Invalid "headers" in discovery.config:\n${errors
        .map((error) => `  - ${error}`)
        .join('\n')}`
    )
  }

  return (config ?? []).map(({ source, headers }) => ({
    source,
    headers: headers.map(({ key, value }) => ({
      key: ALLOWED_HEADERS[key.trim().toLowerCase()].name,
      value: value.trim(),
    })),
  }))
}

/**
 * Sources that only match framework assets or API routes. Headers on those
 * paths do not affect pages, so they cannot block the CMS preview.
 */
const isNonPageSource = (source) => /^\/(_next|api)(\/|$)/.test(source)

/**
 * Whether a `frame-ancestors` directive blocks every other origin: `'none'`,
 * or only `'self'`.
 */
function frameAncestorsBlocksOtherOrigins(csp) {
  const directive = csp
    .split(';')
    .map((part) => part.trim())
    .find((part) => /^frame-ancestors(\s|$)/i.test(part))

  if (!directive) return false

  const sources = directive
    .split(/\s+/)
    .slice(1)
    .map((s) => s.toLowerCase())

  return sources.every((s) => s === "'none'" || s === "'self'")
}

/**
 * The CMS preview loads the store inside an iframe of another origin (the
 * VTEX Admin). Returns a warning for each configured header that stops pages
 * from being framed by other origins, or an empty list.
 *
 * Expects headers already normalized by `getResponseHeaders`.
 *
 * @returns {string[]}
 */
function getCmsPreviewWarnings(headers) {
  const warnings = []

  headers.forEach(({ source, headers: entries }) => {
    if (isNonPageSource(source)) return

    entries.forEach(({ key, value }) => {
      if (key === 'X-Frame-Options') {
        warnings.push(
          `[FastStore] headers: X-Frame-Options "${value}" on "${source}" blocks the CMS preview, which loads the store inside an iframe of the VTEX Admin. ` +
            `Remove it and use Content-Security-Policy frame-ancestors listing the Admin origin instead.`
        )
      }

      if (
        key === 'Content-Security-Policy' &&
        frameAncestorsBlocksOtherOrigins(value)
      ) {
        warnings.push(
          `[FastStore] headers: Content-Security-Policy frame-ancestors on "${source}" only allows the store itself, which blocks the CMS preview (an iframe of the VTEX Admin). ` +
            `Add the Admin origin to frame-ancestors.`
        )
      }
    })
  })

  return warnings
}

module.exports = {
  ALLOWED_HEADER_NAMES,
  validateResponseHeaders,
  getResponseHeaders,
  getCmsPreviewWarnings,
}
