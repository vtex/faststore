import type { NextApiRequest } from 'next'

import { getJWTAutCookie } from './getCookie'
import { getRequestHostname } from './getRequestHostname'
import { singleForwardedHost } from './trustedForwardedHost'

const firstHeader = (
  value: string | string[] | undefined
): string | undefined => {
  if (Array.isArray(value)) {
    return value[0]
  }

  return value
}

/**
 * Whether a decoded VTEX auth JWT belongs to a delegated (impersonation)
 * session. The Identity token exchange issues an OBO token that keeps the
 * Original Shopper as the effective user and carries the Delegate in the
 * actor claims (`authentication.actorId*` in the session).
 */
export const isImpersonationToken = (jwt: unknown): boolean => {
  const claims = jwt as Record<string, unknown> | null

  return Boolean(
    claims?.actorId || claims?.actorIdentifier || claims?.actType || claims?.act
  )
}

export const isImpersonationRequest = (
  request: NextApiRequest,
  account: string
): boolean => {
  const jwt = getJWTAutCookie({ headers: request.headers, account })

  return isImpersonationToken(jwt)
}

/**
 * Rejects cross-site state-changing requests: requires a JSON body (an HTML
 * form or a simple cross-site request cannot send `application/json`) and an
 * `Origin` (or `Referer`) matching the storefront host.
 */
export const validateStateChangingRequest = (
  request: NextApiRequest
): string | null => {
  const contentType = firstHeader(request.headers['content-type'])

  if (
    !contentType ||
    contentType.split(';')[0].trim().toLowerCase() !== 'application/json'
  ) {
    return 'Content-Type must be application/json'
  }

  const source =
    firstHeader(request.headers.origin) ?? firstHeader(request.headers.referer)

  if (!source) {
    const fetchSite = firstHeader(request.headers['sec-fetch-site'])

    if (fetchSite === 'same-origin' || fetchSite === 'none') {
      return null
    }

    return 'Missing Origin header'
  }

  let sourceUrl: URL
  try {
    sourceUrl = new URL(source)
  } catch {
    return 'Invalid Origin header'
  }

  // Preview ingresses may rewrite `Host` and forward the browser host in
  // `x-forwarded-host`, so the Origin hostname may match either one.
  const expectedHosts = [
    getRequestHostname(firstHeader(request.headers.host)),
    getRequestHostname(
      singleForwardedHost(request.headers['x-forwarded-host'])
    ),
  ].filter(Boolean)

  if (!expectedHosts.includes(sourceUrl.hostname.toLowerCase())) {
    return 'Cross-origin request is not allowed'
  }

  return null
}
